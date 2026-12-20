# CampusShare

A file-sharing platform for one college. Students sign in with their college email, upload notes and past papers, and share them privately or with everyone on campus. Built for AWS Winter Hacks 2026.

## Features

- **College-only sign-in** with a one-time code sent to a college email address (Google sign-in also supported).
- **Library**: upload notes and past papers by course, keep them private or make them public to the college.
- **Exam Crunch**: the most downloaded files of recent days, so students find what others actually use before exams.
- **Discussions**: course threads with replies and reactions.
- **Student tools**: course pages, academic calendar, profile and achievements.
- **Safe by default**: a private file owned by someone else returns 404, so the app never reveals that it exists.

## Where AWS fits

CampusShare stores every file in **Amazon S3** (bucket `campusshare-files-rk`, region `ap-southeast-2`, Sydney).

- **Direct browser upload and download.** The File service creates a presigned URL, and the browser sends the file straight to S3 or downloads it from S3. File bytes never pass through our servers.
- **Short-lived, locked-down links.** Upload links fix the file's size and type, and every link expires after five minutes.
- **Private bucket.** Opening an object without a signed link returns `AccessDenied`.
- **Least-privilege IAM.** The File service uses an IAM user whose policy allows only Put, Get, Delete and List on this one bucket.
- **Same code offline.** Local development swaps S3 for SeaweedFS (an S3-compatible store in Docker) by setting one environment variable, `S3_ENDPOINT`.

```
React app ──► BFF ──► File service ──► presigned URL
    │                                        │
    └────────── PUT / GET file bytes ───────►  Amazon S3 (private bucket)
```

## Architecture

```
React app (Vite, :5173)
   │  HttpOnly session cookie only
   ▼
BFF (NestJS, :3000)   sessions in Valkey, the only entry point for the browser
   │  REST + JWT (RS256)
   ▼
Auth :3001   User :3002   File :3003   Community :3004
   │                │
   ▼                ▼
PostgreSQL (one database per service)     Kafka (file.events)
Amazon S3 (files)                         Valkey (sessions)
```

- **BFF** handles sign-in, keeps tokens out of the browser, and forwards calls with the user's access token.
- **Auth** checks the college domain, issues 15-minute JWTs and refresh tokens, and publishes its signing key at `/.well-known/jwks.json`. Other services verify tokens themselves.
- **User** owns profiles and achievements.
- **File** owns file metadata, presigned links, visibility rules and Exam Crunch, and publishes `file.uploaded`, `file.visibility_changed` and `file.deleted` events to Kafka.
- **Community** owns course discussions.
- Each service reads only its own database. Reads are REST, side effects are events.

## Tech stack

TypeScript, NestJS (ESM, Vitest), Prisma 7 with PostgreSQL 17, Kafka 4.1 (Confluent JS client), Valkey 8, Amazon S3 (AWS SDK v3), React + Vite + Tailwind, pnpm workspaces, Docker Compose.

## Repo layout

```
apps/
  auth-svc/       sign-in, tokens, JWKS
  bff/            backend-for-frontend
  user-svc/       profiles, achievements
  file-svc/       files, S3 presigned links, Kafka events
  community-svc/  discussions
  web/            React app
infra/
  docker-compose.yaml   Postgres, Kafka, Valkey, SeaweedFS, Mailpit
```

## Run it locally

Needs Node.js 22+, pnpm and Docker Desktop.

1. Start the infrastructure:
   ```
   docker compose -f infra/docker-compose.yaml up -d
   ```
2. Install dependencies:
   ```
   pnpm install
   ```
3. In each `apps/*` folder, copy `.env.example` to `.env` (the web app uses `.env.local`).
4. Set up each service's database, from inside its folder:
   ```
   pnpm prisma migrate dev
   pnpm prisma generate
   ```
   For auth-svc, also run `node scripts/generate-keys.mjs` once.
5. Start the services and the web app (one terminal each):
   ```
   pnpm --filter auth-svc start:dev
   pnpm --filter user-svc start:dev
   pnpm --filter file-svc start:dev
   pnpm --filter ./apps/community-svc start:dev
   pnpm --filter bff start:dev
   pnpm --filter web dev
   ```
6. Open http://localhost:5173. Sign-in codes arrive in Mailpit at http://localhost:8025.

### Use Amazon S3 instead of SeaweedFS

In `apps/file-svc/.env`, remove `S3_ENDPOINT` and set `S3_REGION`, `S3_BUCKET` and the IAM user's access keys. The bucket needs a CORS rule that allows `PUT` and `GET` from the web app's origin. Never commit real keys.

## Team

Built by Rahil, Shyamtung and Rearden
