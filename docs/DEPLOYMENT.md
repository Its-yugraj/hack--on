# IT INFINITUM 2027 — Production Deployment Guide

## 1. Architecture Overview
- **Frontend**: React + Vite + TypeScript + Tailwind CSS (deployable on **Cloudflare Pages**, **Nginx**, or Docker)
- **Backend**: Java 17 + Spring Boot 3.4 + Flyway + Caffeine Cache + OpenPDF + ZXing + Apache POI (deployable on **AWS Lightsail / EC2**)
- **Database**: **PostgreSQL 16** with automated Flyway schema migrations (`V1__init_schema.sql`, `V2__seed_it_infinitum_2027.sql`)
- **Reverse Proxy & SSL**: **Nginx** + Let's Encrypt Certbot HTTPS

## 2. Docker Compose Deployment (AWS Lightsail / EC2)
1. Copy `.env.example` to `.env` and update:
   - Strong `POSTGRES_PASSWORD`
   - 64+ character `JWT_SECRET`
   - Strong `DEFAULT_ADMIN_PASSWORD`
   - Real Razorpay Test/Live keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_MOCK_MODE=false`)
   - `CORS_ALLOWED_ORIGINS=https://your-domain.com`
2. Launch the full stack:
   ```bash
   docker compose up -d --build
   ```
3. Enable HTTPS with Nginx + Certbot on the host or reverse proxy:
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d itinfinitum.in -d www.itinfinitum.in
   ```

## 3. Cloudflare Pages (Frontend) + AWS Lightsail (Backend) Split Deployment
- **Frontend on Cloudflare Pages**:
  - Build command: `npm run build`
  - Build output directory: `dist`
  - Root directory: `frontend`
  - Environment variable: `VITE_API_BASE_URL=https://api.itinfinitum.in/api`
- **Backend on AWS Lightsail / EC2**:
  - Run PostgreSQL 16 + Spring Boot JAR with `SPRING_PROFILES_ACTIVE=postgres`
  - Set `CORS_ALLOWED_ORIGINS=https://itinfinitum.pages.dev,https://itinfinitum.in`
  - Configure Nginx in front of `127.0.0.1:8080` with `proxy_buffering off` for `/api/public/events/*/stream` (SSE real-time sync).

## 4. Automated PostgreSQL Backups
Add a daily cron job on the database host:
```bash
0 2 * * * pg_dump -U infinitum_admin -Fc it_infinitum > /var/backups/it_infinitum_$(date +\%F).dump
```
Restore if needed with:
```bash
pg_restore -U infinitum_admin -d it_infinitum -c /var/backups/it_infinitum_YYYY-MM-DD.dump
```
