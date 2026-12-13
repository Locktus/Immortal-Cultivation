# Immortal Cultivation

Immortal Cultivation is an online tabletop roleplaying platform for managing characters and campaigns.

## Technology

- React and TypeScript with Vite
- Express and TypeScript
- PostgreSQL with Prisma
- Socket.IO
- Vitest, React Testing Library, Supertest, and Playwright

## Repository structure

- `client/` - React frontend
- `server/` - Express API, Socket.IO server, and Prisma configuration
- `shared/` - Shared types, schemas, and game-rule modules
- `test/` - Integration and end-to-end tests
- `docs/` - Game-rules specifications, reference rulebooks, deployment guide, and testing guide

## Local setup

1. Install Node.js 20 or newer and npm 10 or newer.
2. Install dependencies:
   ```powers
   npm install
   ```
3. Copy `.env.example` to `.env` and configure a PostgreSQL database.
4. Start the development environment:
   ```powers
   npm run dev
   ```

Do not implement or change game mechanics without an approved rules specification. The official rule documents in `docs/reference/` and the extracted specifications in `docs/game_rules/` are authoritative.

## Development conventions

- Use TypeScript strict mode.
- Keep frontend presentation separate from application and API logic.
- Keep game rules in `shared/rules/` or explicitly linked server rules modules.
- Validate requests on the backend.
- Enforce authentication and campaign permissions on every protected operation.
- Never trust browser-generated dice or character calculations.
- Never commit secrets or production database credentials.
- Complete and test each development phase before starting the next.

## Scripts

- `npm run dev` - Start the server development process
- `npm run build` - Build all workspaces
- `npm run typecheck` - Type-check all workspaces
- `npm run test` - Run workspace tests
- `npm run lint` - Run workspace linters
