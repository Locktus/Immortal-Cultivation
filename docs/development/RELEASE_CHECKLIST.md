# Phase 12 Release Checklist

## Automated validation

- [x] Server tests pass
- [x] Frontend route tests pass
- [x] Shared rules tests pass
- [x] Client production build passes
- [x] Server production build passes
- [x] Shared workspace build passes
- [x] Prisma schema validates
- [x] Prisma Client generates
- [x] Production health endpoint responds
- [x] Production SPA route fallback responds

## Security

- [x] Password hashes are not returned
- [x] Sessions use hashed tokens and HTTP-only cookies
- [x] Protected endpoints require authentication
- [x] Character ownership is enforced
- [x] Campaign membership is enforced
- [x] GM-only settings and invitations are enforced
- [x] Private GM notes are excluded from player responses
- [x] Private rolls are filtered to creator and GM
- [x] Dice values are generated server-side
- [x] Security headers are enabled
- [ ] Major dependency findings require an explicit upgrade decision

## Database and deployment

- [ ] Configure a real PostgreSQL `DATABASE_URL`
- [ ] Apply every migration on a fresh database
- [ ] Verify foreign keys and duplicate memberships
- [ ] Configure Render environment variables
- [ ] Run production migrations
- [ ] Deploy the Render web service
- [ ] Verify live authentication, chat, rolls, and SPA routing
- [ ] Configure database backup strategy

## Release decision

The codebase is release-ready for local/CI validation. Live Render deployment is pending deployment credentials and a production PostgreSQL instance. Do not claim a live deployment until those external steps are verified.
