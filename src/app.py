import os
import threading
import time
from collections import deque
from pathlib import Path

from flask import Blueprint, Flask, jsonify, request, send_from_directory

from Database.database import SqlitePetRepository, default_db_path
from domain import (
    Clock,
    FoodError,
    InvalidOwnerIdError,
    InvalidPetNameError,
    Pet,
    PetDeadError,
    PetLimitReachedError,
    PetNotFoundError,
    PlayResultError,
    SleepStateError,
    UnknownActionError,
    normalize_owner_id,
)
from repository import JsonPetRepository, PetRepository
from service import PetService


class RateLimiter:
    def __init__(self, limit: int, window_seconds: int = 60) -> None:
        self.limit = limit
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def allow(self, key: str) -> bool:
        if self.limit <= 0:
            return True
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._hits.setdefault(key, deque())
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= self.limit:
                return False
            bucket.append(now)
            return True


def default_data_path() -> Path:
    override = os.environ.get("RESTAGOTCHI_DATA")
    if override:
        return Path(override)
    return Path(__file__).resolve().parent / "data" / "pets.json"


def default_frontend_dir() -> Path:
    override = os.environ.get("FRONTEND_DIST")
    if override:
        return Path(override)
    return Path(__file__).resolve().parent / "static_frontend"


def default_repository() -> PetRepository:
    """Pick storage from RESTAGOTCHI_STORAGE: "sqlite" (default) or "json"."""

    storage = os.environ.get("RESTAGOTCHI_STORAGE", "sqlite").strip().lower()
    if storage == "sqlite":
        return SqlitePetRepository(default_db_path())
    if storage == "json":
        return JsonPetRepository(default_data_path())
    raise ValueError(f"Unknown RESTAGOTCHI_STORAGE '{storage}', use 'sqlite' or 'json'")


def current_owner_id() -> str:
    return normalize_owner_id(request.headers.get("X-Client-Id"))


def client_ip() -> str:
    forwarded = request.headers.get("X-Forwarded-For", "")
    if forwarded:
        return forwarded.split(",", 1)[0].strip()
    return request.remote_addr or "unknown"


def pet_resource(pet: Pet) -> dict:
    data = pet.to_dict()
    data.pop("owner_id", None)
    data["is_sleeping"] = pet.sleep is not None
    data["sleep_remaining_seconds"] = (
        (pet.sleep.ends_at - pet.updated_at).total_seconds() if pet.sleep else 0
    )
    data["stats"] = {key: round(value, 1) for key, value in data["stats"].items()}
    return data


def create_app(
    repository: PetRepository | None = None,
    clock: Clock | None = None,
    frontend_dir: Path | None = None,
    rate_limit: int = 120,
) -> Flask:
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = 16 * 1024
    repo = repository or default_repository()
    service = PetService(repo, clock=clock)
    limiter = RateLimiter(rate_limit)
    static_dir = Path(frontend_dir) if frontend_dir is not None else default_frontend_dir()
    static_root = static_dir.resolve()

    @app.errorhandler(413)
    def handle_payload_too_large(_exc):
        return jsonify({"error": "Payload too large"}), 413

    @app.after_request
    def apply_security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        response.headers.setdefault(
            "Permissions-Policy",
            "camera=(), microphone=(), geolocation=()",
        )
        response.headers.setdefault(
            "Content-Security-Policy",
            "default-src 'self'; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com; "
            "img-src 'self' data: blob:; "
            "script-src 'self'; "
            "connect-src 'self'; "
            "frame-ancestors 'none'",
        )
        return response

    api = Blueprint("api", __name__, url_prefix="/api")

    @api.before_request
    def enforce_rate_limit():
        if request.path == "/api/health":
            return None
        if not limiter.allow(client_ip()):
            return jsonify({"error": "Too many requests"}), 429
        return None

    @api.errorhandler(InvalidOwnerIdError)
    def handle_invalid_owner_id(exc):
        return jsonify({"error": str(exc)}), 400

    @api.get("")
    @api.get("/")
    def api_index():
        return jsonify({"status": "alive", "message": "RESTagotchi API is ready!"})

    @api.get("/health")
    def health():
        service.health_check()
        return jsonify({"status": "ok"})

    @api.get("/actions")
    def list_actions():
        return jsonify(service.list_actions())

    @api.get("/foods")
    def list_foods():
        return jsonify(service.list_foods())

    @api.post("/pets")
    def create_pet():
        body = request.get_json(silent=True)
        if not isinstance(body, dict):
            body = {}
        try:
            pet = service.create_pet(body.get("name", ""), owner_id=current_owner_id())
        except InvalidPetNameError as exc:
            return jsonify({"error": str(exc)}), 400
        except PetLimitReachedError as exc:
            return jsonify({"error": str(exc)}), 429
        return jsonify(pet_resource(pet)), 201

    @api.get("/pets")
    def list_pets():
        return jsonify(
            [pet_resource(pet) for pet in service.list_pets(owner_id=current_owner_id())]
        )

    @api.get("/pets/<pet_id>")
    def get_pet(pet_id):
        try:
            pet = service.get_pet(pet_id, owner_id=current_owner_id())
        except PetNotFoundError:
            return jsonify({"error": "Pet not found"}), 404
        return jsonify(pet_resource(pet))

    @api.delete("/pets/<pet_id>")
    def delete_pet(pet_id):
        try:
            service.delete_pet(pet_id, owner_id=current_owner_id())
        except PetNotFoundError:
            return jsonify({"error": "Pet not found"}), 404
        return "", 204

    @api.post("/pets/<pet_id>/actions/<action_name>")
    def perform_action(pet_id, action_name):
        body = request.get_json(silent=True)
        filename = body.get("file") if isinstance(body, dict) else None
        result = body.get("result") if isinstance(body, dict) else None
        try:
            pet, meal = service.perform_action(
                pet_id,
                action_name.strip().lower(),
                filename=filename,
                result=result,
                owner_id=current_owner_id(),
            )
        except PetNotFoundError:
            return jsonify({"error": "Pet not found"}), 404
        except PetDeadError as exc:
            return jsonify(
                {
                    "error": "Pet is dead",
                    "cause_of_death": exc.pet.cause_of_death,
                    "pet": pet_resource(exc.pet),
                }
            ), 409
        except SleepStateError as exc:
            return jsonify({"error": str(exc)}), 409
        except UnknownActionError:
            return jsonify({"error": "Unknown action"}), 400
        except (FoodError, PlayResultError) as exc:
            return jsonify({"error": str(exc)}), 400
        payload = pet_resource(pet)
        if meal is not None:
            payload["meal"] = meal
        return jsonify(payload)

    app.register_blueprint(api)

    @app.get("/")
    def serve_index():
        # if os.environ.get("RENDER"): 
        #         raise RuntimeError("Example ERROR")
        if (static_root / "index.html").is_file():
            return send_from_directory(static_root, "index.html")
        return jsonify({"status": "alive", "message": "RESTagotchi API is ready!"})

    @app.get("/<path:asset_path>")
    def serve_frontend(asset_path):
        if asset_path == "api" or asset_path.startswith("api/"):
            return jsonify({"error": "Not found"}), 404
        candidate = (static_root / asset_path).resolve()
        if candidate.is_relative_to(static_root) and candidate.is_file():
            return send_from_directory(static_root, asset_path)
        if (static_root / "index.html").is_file():
            return send_from_directory(static_root, "index.html")
        return jsonify({"error": "Not found"}), 404

    return app


app = create_app()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    debug = os.environ.get("FLASK_DEBUG", "").lower() in ("1", "true")
    app.run(host="0.0.0.0", port=port, debug=debug)
