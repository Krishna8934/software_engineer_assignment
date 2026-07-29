# Deployment Ready Overview

This application is ready for local running and containerized production environments.

---

## 1. Quick Local running (without Docker)

If you wish to run the app directly on your host environment (using Python and Node):

### Backend Setup
1. Open a terminal session in the project root directory (`software_engineer_assignment`).
2. Initialize virtual environment:
   ```bash
   cd backend
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   pip install httpx
   cd ..
   ```
3. Run the database seeding and start the API server from the project root:
   ```bash
   python -m backend.app.core.seed
   uvicorn backend.app.main:app --reload --port 8000
   ```
4. Access API docs at `http://localhost:8000/docs`

### Frontend Setup
1. Open a second terminal session in `/frontend/` directory.
2. Install packages and launch the development dashboard:
   ```bash
   npm install
   npm run dev
   ```
3. Open your browser to `http://localhost:3000`

---

## 2. Docker Compose Deployment (Production Grade)

The root folder contains a multi-container `docker-compose.yml` linking Postgres, FastAPI backend, and Next.js frontend:

```bash
# Build and boot all containers
docker compose up --build -d

# Verify all containers are online
docker compose ps
```

* Ports exposed:
  - Frontend client: `3000`
  - Backend API: `8000`
  - PostgreSQL database: `5432`

---

## 3. Production Environment Variables (.env)

Below are the variables to configure in production:

| Variable | Description | Recommended Value |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host:5432/dbname` |
| `SECRET_KEY` | JWT signing secret | Secure random string (e.g. `openssl rand -hex 32`) |
| `UPLOAD_DIR` | Receipt files storage directory | `/var/corporate/uploads` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Expiration limit for active JWT logins | `1440` (1 day) |

---

## 4. Production Security & Scaling Strategies

1. **Static Previews**: Set up Nginx or AWS S3 as a reverse proxy/CDN in front of the `/uploads` static route. Do not serve receipt previews directly from uvicorn in production.
2. **Reverse Proxy SSL**: Terminate SSL at Nginx, Cloudflare, or AWS ALB. Reject unencrypted HTTP traffic.
3. **Database Backups**: Enable Write-Ahead Logging (WAL) and automated backups (e.g., pgBackRest) on Postgres. Ensure database volumes are backed up regularly.
4. **Horizontal Scaling**:
   - Backend: Run uvicorn inside Gunicorn with multiple worker processes. Scale stateless uvicorn containers behind a load balancer.
   - Frontend: Deploy the Next.js production build using CDN nodes or node servers behind load balancers.
