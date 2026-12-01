# Phase 0 Implementation Plan

The application will be implemented as a small npm workspace monorepo:

1. `client/` - React, Vite, and the responsive browser interface.
2. `server/` - Express REST API, Prisma access, authentication, authorisation, and Socket.IO.
3. `shared/` - Shared TypeScript types, validation schemas, and verified game rules.
4. `test/` - Integration and browser end-to-end tests.

## Phase sequence

Development will follow the phase order in `Instructions.md`:

- Foundation and visual shell
- Database and authentication
- Personal character library
- Character creation and verified game rules
- Campaign management
- Campaign character copies
- Real-time chat
- Server-authoritative dice rolls
- Combined activity experience
- Verified progression and GM utilities
- Testing, security review, and Render deployment

## Phase gate

A phase is not complete until the relevant functionality is implemented, integrated, tested, documented, and reviewed. Unverified game mechanics must remain placeholders or omitted rather than being invented.
