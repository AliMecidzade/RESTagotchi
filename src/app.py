import os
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
    PetNotFoundError,
    PlayResultError,
    UnknownActionError,
    normalize_owner_id,
)
from repository import JsonPetRepository, PetRepository
from service import PetService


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


def pet_resource(pet: Pet) -> dict:
    data = pet.to_dict()
    data["stats"] = {key: round(value, 1) for key, value in data["stats"].items()}
    return data


def create_app(
    repository: PetRepository | None = None,
    clock: Clock | None = None,
    frontend_dir: Path | None = None,
) -> Flask:
    app = Flask(__name__)
    repo = repository or default_repository()
    service = PetService(repo, clock=clock)
    static_dir = Path(frontend_dir) if frontend_dir is not None else default_frontend_dir()
    static_root = static_dir.resolve()

    api = Blueprint("api", __name__, url_prefix="/api")

    @api.errorhandler(InvalidOwnerIdError)
    def handle_invalid_owner_id(exc):
        return jsonify({"error": str(exc)}), 400

    @api.get("")
    @api.get("/")
    def api_index():
        return jsonify({"status": "alive", "message": "RESTagotchi API is ready!"})

    @api.get("/health")
    def health():
        return jsonify(
            {
                "status": "ok",
                "storage": type(repo).__name__,
                "pets_count": service.count_pets(),
            }
        )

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
