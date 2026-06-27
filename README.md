# Multi-Service Application Orchestration with Docker Compose

An enterprise-grade, containerized multi-service web application orchestrated using **Docker Compose**. This setup features a React frontend, Node.js Express backend, PostgreSQL database, Redis cache, and a RabbitMQ message broker, demonstrating production-ready containerization, custom isolated bridge networking, data persistence, and health-check-driven startup sequencing.

---

## 🏗️ Architecture Design & Data Flow

All services communicate securely inside a user-defined isolated bridge network (`app_network`), practicing the **principle of least privilege**. Only the Frontend service exposes ports to the host machine.

```mermaid
graph TD
    User["User Web Browser"] -->|HTTP / Host Port 8080| Frontend["Frontend Container (React / Vite / Nginx)"]
    
    subgraph app_network ["Custom Bridge Network (app_network)"]
        Frontend -->|API Requests /api/health| Backend["Backend API Container (Node.js / Express)"]
        Backend -->|TCP 5432: SQL| Postgres["PostgreSQL Database (Official Image)"]
        Backend -->|TCP 6379: Cache| Redis["Redis Cache (Official Image)"]
        Backend -->|TCP 5672: AMQP| RabbitMQ["RabbitMQ Broker (Official Image)"]
    end
    
    subgraph Storage ["Storage Layer"]
        Postgres -->|Persists Data| pg_data[("Named Volume: pg_data")]
    end
    
    subgraph Host ["Local Development Context"]
        local_code["Local Source Code (Bind Mounts)"] -.->|Hot Reloading| Frontend
        local_code -.->|Hot Reloading| Backend
    end
```

---

## 🛠️ Stack Components

1. **Frontend (Client UI)**: A React + TypeScript Single Page Application (SPA) styled with Tailwind CSS. Served by Nginx in production, and Vite in development.
2. **Backend (Gateway API)**: A Node.js Express API that connects to PostgreSQL, Redis, and RabbitMQ, serving dynamic health status logs.
3. **PostgreSQL**: Robust, ACID-compliant relational storage using the official `postgres:15-alpine` image.
4. **Redis**: An in-memory data cache built using the official `redis:7-alpine` image.
5. **RabbitMQ**: A decoupled message broker facilitating asynchronous queue patterns via the official `rabbitmq:3-management-alpine` image.

---

## 🚦 Startup Sequence & Health Checking

To prevent race conditions during startup (e.g., the backend attempting to query PostgreSQL before it's ready to accept TCP connections), the stack utilizes health checks and advanced dependency declarations:

- **PostgreSQL Health Check**:
  Uses `pg_isready` to verify database engine readiness:
  ```yaml
  healthcheck:
    test: ["CMD-SHELL", "pg_isready -d ${DB_NAME} -U ${DB_USER}"]
    interval: 5s
    timeout: 5s
    retries: 5
  ```
- **Backend Startup Dependency**:
  Waits until PostgreSQL is fully healthy and RabbitMQ/Redis are started:
  ```yaml
  depends_on:
    postgres:
      condition: service_healthy
    rabbitmq:
      condition: service_started
    redis:
      condition: service_started
  ```

---

## 🎛️ Configuration & Secret Management

Configuration is handled dynamically using local environment variables, adhering strictly to **Twelve-Factor App** methodologies. 

Copy the template configuration file to prepare your local development environment:
```bash
cp .env.example .env
```

### Environment Keys Reference:
| Key | Default Value | Description |
| :--- | :--- | :--- |
| `DB_USER` | `postgres` | PostgreSQL default username |
| `DB_PASSWORD` | `mysecurepassword` | PostgreSQL default password |
| `DB_NAME` | `orchestration_db` | Main application database name |
| `DB_HOST` | `postgres` | Internal network host alias for Postgres |
| `DB_PORT` | `5432` | Internal network port for Postgres |
| `REDIS_HOST` | `redis` | Internal network host alias for Redis |
| `REDIS_PORT` | `6379` | Internal network port for Redis |
| `RABBITMQ_USER` | `guest` | RabbitMQ dashboard username |
| `RABBITMQ_PASSWORD`| `guest` | RabbitMQ dashboard password |
| `RABBITMQ_HOST` | `rabbitmq` | Internal network host alias for RabbitMQ |
| `RABBITMQ_PORT` | `5672` | Internal network port for RabbitMQ |

---

## 🚀 Getting Started

### Prerequisites
- Docker Engine installed.
- Docker Compose V2 installed.

### 1. Running in Development (With Live Reload)
The development workflow leverages `docker-compose.override.yml` to set up local bind mounts and mount anonymous volumes over `node_modules`.

To start development services:
```bash
docker compose up --build
```

- **Frontend Application**: Navigate to `http://localhost:8080`
- **Backend API**: Accessible at `http://localhost:5000`
- **RabbitMQ Management Dashboard**: Navigate to `http://localhost:15672` (using user/pass from `.env`)

### 2. Running in Production
Production mode runs the clean, multi-staged compiled images without code bind mounts or debugging port exposures on the host:
```bash
docker compose -f docker-compose.yml up -d --build
```

---

## 🧪 Verification & Manual Testing

### 1. Verify Connectivity
Test the proxy gateway routing via the Frontend container to request backend service metrics:
```bash
curl -s http://localhost:8080/api/health
```
**Expected Response**:
```json
{
  "status": "healthy",
  "timestamp": "2026-06-27T09:38:01.879Z",
  "services": {
    "postgres": { "status": "connected", "details": null },
    "redis": { "status": "connected", "details": null },
    "rabbitmq": { "status": "connected", "details": null }
  }
}
```

### 2. Verify Data Persistence
1. Insert a record directly inside the PostgreSQL container:
   ```bash
   docker exec -it <postgres-container-name> psql -U postgres -d orchestration_db -c "CREATE TABLE test (id SERIAL PRIMARY KEY, value VARCHAR(255)); INSERT INTO test (value) VALUES ('Persistence Test OK');"
   ```
2. Stop and delete the container stack:
   ```bash
   docker compose down
   ```
3. Re-launch the stack:
   ```bash
   docker compose up -d
   ```
4. Query the database to verify the record survived the container teardown:
   ```bash
   docker exec -it <postgres-container-name> psql -U postgres -d orchestration_db -c "SELECT * FROM test;"
   ```

### 3. Verify Live Code Reloading
1. Edit a console print or string in `backend/server.js`.
2. Save the file.
3. Stream the container logs:
   ```bash
   docker compose logs -f backend
   ```
4. Observe `nodemon` automatically detecting the change and restarting the service without rebuilding the image.
