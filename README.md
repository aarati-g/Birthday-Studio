# Surprise Studio

**Make Someone Feel Special. Anytime. Anywhere.**

Create beautiful, personal surprises filled with memories, messages, music and moments that matter — for any occasion or simply just because — and share them through private links.

## Tech Stack

- **Frontend**: React, Vite, TypeScript, Plain CSS & CSS Modules (no Tailwind CSS)
- **Backend**: Node.js, Express, TypeScript, Zod, JWT (`jsonwebtoken`), `bcryptjs`
- **Database**: PostgreSQL (`pg`) with idempotent SQL migrations
- **Cloud Image Storage**: Provider-ready abstraction (`Cloudinary` / `S3`) via environment variables

## Project Structure

- `client/` — React + Vite application (`styles/`, `components/`, `pages/`, `context/`, `services/`)
- `server/` — Express API (`config/`, `db/migrations/`, `middleware/`, `routes/`, `services/`, `tests/`)
- `docker-compose.yml` — Local PostgreSQL 16 container

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start PostgreSQL** (via Docker or your local Postgres instance):
   ```bash
   docker compose up -d
   ```

3. **Configure environment variables**:
   Copy `server/.env.example` to `server/.env` and set your `DATABASE_URL`, `JWT_SECRET`, and `GEMINI_API_KEY` (plus `GEMINI_MODEL` / `GEMINI_FALLBACK_MODEL`).
   Optionally copy `client/.env.example` to `client/.env`.

4. **Run database migrations**:
   ```bash
   npm run db:migrate
   ```

5. **Run development servers** (API on `:4000`, Vite on `:5173`):
   ```bash
   npm run dev
   ```

## Testing & Building

- Run all backend and frontend tests:
  ```bash
  npm test
  ```
- Build both packages for production:
  ```bash
  npm run build
  ```
