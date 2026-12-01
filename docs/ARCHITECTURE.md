# IMMORTAL CULTIVATION
# Application Architecture Specification

**Document:** Architecture Specification  
**Version:** 1.0  
**Status:** Initial Architecture

---

# 1. PURPOSE

This document defines the technical architecture of the Immortal Cultivation web application.

It establishes how the frontend, backend, database, real-time communication, and game rules systems should interact.

The architecture should remain straightforward and maintainable.

The project is intended for a small hobby deployment on Render.

Avoid unnecessary infrastructure and complexity.

# 2. TECHNOLOGY STACK

## Frontend

- React
- TypeScript
- Vite
- React Router
- CSS Modules or equivalent lightweight styling.

## Backend

- Node.js
- TypeScript
- Express.

## Database

- PostgreSQL
- Prisma ORM.

## Real-time communication

- Socket.IO.

## Testing

- Vitest.
- React Testing Library.
- Supertest.
- Playwright.

## Hosting

- Render.

Any major change to these technologies requires a documented reason and project owner approval.

# 3. SYSTEM OVERVIEW

The application follows a client-server architecture.

The frontend handles presentation and user interaction.

The backend handles:

- Authentication.
- Permissions.
- Business logic.
- Game rules.
- Dice generation.
- Data validation.
- Database access.
- Real-time event authorisation.

PostgreSQL stores persistent application data.

Socket.IO provides real-time communication.

# 4. HIGH-LEVEL ARCHITECTURE

```mermaid
flowchart TD
    USER[Player or GM]
    CLIENT[React Frontend]
    REST[Express REST API]
    SOCKET[Socket.IO Server]
    AUTH[Authentication]
    PERM[Authorisation]
    SERVICES[Application Services]
    RULES[Game Rules Engine]
    DB[(PostgreSQL)]

    USER --> CLIENT
    CLIENT --> REST
    CLIENT <--> SOCKET

    REST --> AUTH
    SOCKET --> AUTH

    AUTH --> PERM
    PERM --> SERVICES
    SERVICES --> RULES
    SERVICES --> DB
    RULES --> DB

    DB --> SERVICES
    SERVICES --> REST
    SERVICES --> SOCKET
```

# 5. FRONTEND ARCHITECTURE

The frontend should be organised by features and reusable components.

Suggested structure:

```text
client/src/
│
├── app/
│   ├── App.tsx
│   ├── router.tsx
│   └── providers/
│
├── components/
│   ├── layout/
│   ├── ui/
│   └── shared/
│
├── features/
│   ├── auth/
│   ├── dashboard/
│   ├── characters/
│   ├── character-creation/
│   ├── campaigns/
│   ├── invitations/
│   ├── activity/
│   └── settings/
│
├── hooks/
├── services/
├── styles/
├── types/
└── main.tsx
```

Feature-specific components should remain within their relevant feature folders.

Shared components should only contain functionality genuinely reused across multiple features.

# 6. BACKEND ARCHITECTURE

Suggested structure:

```text
server/src/
│
├── config/
│
├── middleware/
│   ├── authentication/
│   ├── authorisation/
│   ├── validation/
│   └── error-handling/
│
├── routes/
│
├── controllers/
│
├── services/
│   ├── authentication/
│   ├── characters/
│   ├── campaigns/
│   ├── invitations/
│   ├── activity/
│   └── users/
│
├── repositories/
│
├── rules/
│   ├── character/
│   ├── dice/
│   └── cultivation/
│
├── sockets/
│
├── schemas/
│
└── index.ts
```

## Responsibilities

Routes define HTTP endpoints.

Controllers handle requests and responses.

Services implement application operations.

Repositories manage database access where useful.

Middleware handles authentication, permissions, validation, and errors.

Rules modules implement verified game mechanics.

Socket handlers manage real-time events.

# 7. SHARED RULES ARCHITECTURE

Game rules must be separated from the user interface.

The rules engine should be usable by both the frontend and backend where appropriate.

However, the backend remains authoritative.

Suggested structure:

```text
shared/rules/
│
├── character/
├── attributes/
├── talents/
├── backgrounds/
├── physiques/
├── cultivation/
├── techniques/
├── body-cultivation/
├── dice/
└── validation/
```

Rules modules should contain:

- Verified formulas.
- Structured option definitions.
- Prerequisites.
- Validation functions.
- Derived value calculations.
- Rule version identifiers where appropriate.

Do not implement unverified mechanics.

# 8. DATABASE ARCHITECTURE

PostgreSQL is the persistent source of truth.

Prisma is used for database access and migrations.

All important application data must be stored in the database.

Do not rely on the Render service filesystem for persistent user data.

Use database transactions for operations involving multiple related records.

# 9. REAL-TIME ARCHITECTURE

Socket.IO is used for:

- Chat messages.
- Public roll events.
- Authorised private roll events.
- Campaign activity notifications.

Users join campaign-specific rooms only after authentication and membership validation.

Public and private activity must use separate authorisation paths.

Private information must never be broadcast to the general campaign room.

# 10. ACTIVITY FLOW

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant S as Socket Server
    participant A as Authorisation
    participant D as Database
    participant O as Other Members

    U->>F: Send chat message
    F->>S: Submit message
    S->>A: Verify identity and membership
    A-->>S: Authorised
    S->>D: Save message
    D-->>S: Saved
    S->>O: Broadcast new message
    S-->>F: Confirm accepted message
```

Persist activity before broadcasting it.

The database must remain the source of truth.

# 11. AUTHENTICATION AND AUTHORISATION

Authentication identifies the user.

Authorisation determines what the user may do.

These are separate responsibilities.

Every protected REST endpoint and Socket.IO event must enforce the relevant permissions.

Do not rely on frontend visibility controls.

# 12. ERROR HANDLING

Use centralised error handling.

Errors should be logged on the server.

The frontend should receive safe, understandable error responses.

Never expose:

- Password hashes.
- Session secrets.
- Stack traces in production.
- Private character data.
- Unauthorised activity records.

# 13. CONFIGURATION

Use environment variables for:

- Database connection.
- Session secrets.
- Application environment.
- Frontend URL where needed.
- Allowed origins.
- Other deployment-specific configuration.

Maintain `.env.example`.

Never commit actual secrets.

# 14. DEPLOYMENT ARCHITECTURE

The initial production deployment should use:

- One Render web service.
- One PostgreSQL database.
- The compiled React frontend.
- The Express API.
- Socket.IO on the same application service.

This avoids unnecessary infrastructure.

The frontend and backend may be served from the same public origin in production to simplify session handling and deployment.

# 15. ARCHITECTURAL CONSTRAINTS

1. Keep the system modular.
2. Do not introduce microservices.
3. Do not introduce multiple databases.
4. Avoid unnecessary external services.
5. Keep game rules separate from presentation.
6. Validate requests on the backend.
7. Persist all important activity.
8. Enforce permissions server-side.
9. Make real-time activity recoverable.
10. Keep the architecture suitable for a small hobby deployment.

# 16. FUTURE EXPANSION

The architecture should allow future addition of:

- Combat tracking.
- Initiative.
- NPC management.
- Maps and tokens.
- Crafting.
- Inventory.
- Technique catalogue.
- Campaign announcements.
- GM notes.
- File attachments.

These features must not complicate the initial Version 1 architecture unnecessarily.

# 17. ARCHITECTURE REVIEW

Update this document when a major architectural decision changes.

Document:

- The decision.
- The reason.
- The affected modules.
- Migration requirements.
- Potential consequences.

Do not silently introduce major architectural changes.