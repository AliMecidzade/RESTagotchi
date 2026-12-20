FROM node:22-alpine AS frontend-builder
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY ./src .
COPY --from=frontend-builder /frontend/dist ./static_frontend

RUN adduser --disabled-password --gecos "" appuser \
    && mkdir -p /app/Database /data \
    && chown -R appuser:appuser /app/Database /data

USER appuser

EXPOSE 5000
CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT:-5000} --workers 1 --threads 4 --timeout 30 --graceful-timeout 15 --max-requests 1000 app:app"]
