# IMMORTAL CULTIVATION
# Deployment Guide

**Document:** Deployment Guide  
**Version:** 1.0  
**Target Hosting:** Render  
**Status:** Initial Deployment Plan

---

# 1. PURPOSE

This document defines the deployment process for the Immortal Cultivation application.

The intended deployment is a low-cost hobby project hosted on Render.

The deployment should use as few services as reasonably possible.

Verify current Render service capabilities, pricing, limits, and database policies before configuring production.

Do not assume that free-tier services have permanent storage or unlimited availability.

# 2. DEPLOYMENT ARCHITECTURE

The initial deployment should consist of:

- One Render web service.
- One PostgreSQL database.
- The compiled React frontend.
- The Express backend.
- Socket.IO running alongside the backend.

Suggested architecture:

```mermaid
flowchart TD
    USER[User Browser]
    WEB[Render Web Service]
    FRONTEND[React Production Build]
    API[Express API]
    SOCKET[Socket.IO]
    DB[(Render PostgreSQL)]

    USER --> WEB
    WEB --> FRONTEND
    USER --> API
    USER <--> SOCKET

    API --> DB
    SOCKET --> API
```

Where practical, serve the frontend and backend from the same public origin.

This can simplify session handling, CORS, and deployment.

# 3. ENVIRONMENT VARIABLES

Use environment variables for production configuration.

Potential variables:

```env
NODE_ENV=production
PORT=10000

DATABASE_URL=

SESSION_SECRET=

APP_URL=

CLIENT_URL=
```

The exact variables must match the implementation.

Do not hardcode secrets.

Do not commit production credentials.

Maintain a `.env.example` containing safe placeholders.

# 4. DATABASE DEPLOYMENT

Use PostgreSQL.

Before deployment:

1. Create the production database.
2. Obtain its connection string.
3. Configure the connection string securely.
4. Configure Prisma.
5. Verify network connectivity.
6. Run migrations.
7. Verify the schema.
8. Test database access from the application.

Do not use development database credentials in production.

Do not reset the production database to resolve migration problems.

# 5. BUILD PROCESS

The production build must:

1. Install dependencies.
2. Generate Prisma client.
3. Run the appropriate database migration process.
4. Build the React frontend.
5. Build the TypeScript backend.
6. Start the production server.

Use scripts appropriate to the final repository structure.

Do not run development servers in production.

# 6. RENDER WEB SERVICE

Configure a Render web service using the repository.

The build command and start command must match the actual project configuration.

Because the build compiles TypeScript and bundles the frontend, install development dependencies during the build even when `NODE_ENV=production` is set:

```text
npm ci --include=dev && npm run build:production && npm run migrate:production
```

For a manually configured Render service, enter this as its **Build Command**. `npm ci --include=dev` installs the locked development dependencies needed by TypeScript and Vite; the service can still run with `NODE_ENV=production`.

Ensure the server listens on the port provided by the hosting environment.

The application should expose a health-check endpoint.

Suggested endpoint:

```text
GET /health
```

The health endpoint should confirm that the application is running.

Where appropriate, include a safe database connectivity check.

Do not expose sensitive configuration through the health endpoint.

# 7. FRONTEND AND BACKEND ROUTING

If the frontend is served by Express:

- Serve the compiled frontend assets.
- Serve API routes under `/api`.
- Serve the frontend application for valid client-side routes.
- Ensure API errors do not accidentally return the frontend HTML page.

If frontend and backend are hosted separately, configure CORS and session handling appropriately.

Prefer the simplest secure deployment arrangement.

# 8. SOCKET.IO DEPLOYMENT

Ensure Socket.IO works in production.

Test:

- Authenticated connections.
- Campaign room joining.
- Chat events.
- Public roll events.
- Private roll events.
- Disconnect handling.
- Reconnection.

Do not assume that local development behaviour guarantees production compatibility.

# 9. SECURITY CONFIGURATION

Before production:

- Enable HTTPS.
- Configure secure cookies.
- Configure session secrets.
- Restrict allowed origins.
- Verify authentication.
- Verify authorisation.
- Verify private roll delivery.
- Check request validation.
- Configure appropriate security headers.
- Avoid exposing debug information.
- Ensure secrets are stored in environment variables.

# 10. DATABASE MIGRATIONS

Use Prisma migrations.

Production migrations should be deliberate and reviewed.

Do not use schema reset commands against production.

Before a migration:

1. Review the schema change.
2. Review the generated migration.
3. Test against development data.
4. Consider data preservation.
5. Back up important production data where appropriate.
6. Apply the migration.
7. Verify the application.

# 11. LOGGING

Log useful application information.

Examples:

- Application startup.
- Database connection failures.
- Unexpected errors.
- Authentication failures where appropriate.
- Important system failures.

Do not log:

- Passwords.
- Session tokens.
- Invitation secrets.
- Sensitive character information unnecessarily.
- Private roll contents unnecessarily.

# 12. BACKUPS

Create a backup and recovery plan.

Before public release:

- Identify the database backup method.
- Understand retention limitations.
- Document restoration steps.
- Test restoration where practical.

Do not assume that the hosting provider's default backup policy meets project needs.

# 13. DEPLOYMENT CHECKLIST

## Before deployment

- [ ] Production build succeeds locally.
- [ ] Environment variables are documented.
- [ ] No secrets are committed.
- [ ] Database migrations are ready.
- [ ] Production database exists.
- [ ] Authentication is tested.
- [ ] Permissions are tested.
- [ ] Private rolls are tested.
- [ ] Socket.IO is tested.
- [ ] Health endpoint works.

## During deployment

- [ ] Render service is configured.
- [ ] Environment variables are set.
- [ ] Database connection is configured.
- [ ] Migrations run successfully.
- [ ] Build completes.
- [ ] Service starts.
- [ ] Health endpoint responds.

## After deployment

- [ ] Registration works.
- [ ] Login works.
- [ ] Character creation works.
- [ ] Campaign creation works.
- [ ] Invitations work.
- [ ] Campaign chat works.
- [ ] Public rolls work.
- [ ] Private rolls work.
- [ ] Data persists.
- [ ] Mobile layout works.

# 14. ROLLBACK PLAN

Document how to recover from a failed deployment.

Possible actions:

- Revert the application code to a known working release.
- Restore a database backup if required.
- Apply a corrective migration.
- Disable a broken feature temporarily.

Never perform destructive database operations without understanding their consequences.

# 15. PRODUCTION MONITORING

Monitor:

- Service availability.
- Application errors.
- Database connection failures.
- Unexpected restarts.
- Deployment failures.
- Authentication problems.

Use available Render logs and health information.

Keep monitoring proportionate to a hobby project.

# 16. VERSION 1 RELEASE

Version 1 may be considered deployed only when:

1. The production service starts successfully.
2. The database is accessible.
3. Migrations are applied.
4. Authentication works.
5. Characters can be managed.
6. Campaigns can be managed.
7. Chat works.
8. Public and private rolls work.
9. Permissions are enforced.
10. Data persists.
11. Critical user journeys have been tested.

A successful build is not the same as a successful deployment.

The live application must be tested.