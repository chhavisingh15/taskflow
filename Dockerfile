FROM node:24-bookworm-slim AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.13-slim
WORKDIR /srv/backend
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/main.py backend/models.py ./
COPY --from=ui /ui/dist /srv/frontend/dist
USER 10001:10001
EXPOSE 8000
CMD ["sh","-c","exec python -m uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]

