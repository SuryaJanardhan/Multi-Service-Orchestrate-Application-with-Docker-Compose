# Multi-Service Application Orchestration with Docker Compose

This project orchestrates a multi-service web application utilizing Docker Compose. It demonstrates containerization, custom bridge networking, service dependency coordination with health checks, environment variables config, and volume persistence.

## Architecture Diagram

- **Frontend Container** (Vite / React / TypeScript + Nginx) -> Exposes port `8080` to the Host.
- **Backend API Container** (Node.js / Express) -> Connects to Postgres, Redis, and RabbitMQ inside the custom network.
- **PostgreSQL Database** -> Persistent SQL database backed by a Docker named volume (`pg_data`).
- **Redis Cache** -> In-memory data store.
- **RabbitMQ Broker** -> Message queue broker.

All services communicate securely inside a isolated user-defined Docker bridge network: `app_network`. Only the Frontend exposes public ports to the host machine.

## Getting Started

1. Set up `.env` (copied from `.env.example`).
2. Run local development with live reload:
   ```bash
   docker-compose up --build
   ```
3. Access Frontend at `http://localhost:8080`.
