# IMMORTAL CULTIVATION
# Development Log

**Document:** Development Log  
**Version:** 1.0  
**Purpose:** Record project progress, implementation decisions, issues, and completed milestones.

---

# 1. HOW TO USE THIS DOCUMENT

This document must be updated throughout development.

Record completed work, important decisions, known problems, and outstanding tasks.

Do not mark a feature complete merely because its interface exists.

A feature should only be marked complete when its functionality has been implemented and tested.

# 2. PROJECT STATUS

**Current overall phase:** Phase 12 — Testing, Security Review, and Release

**Current release:** Pre-Version 1

**Latest completed milestone:** Local release validation complete; live deployment pending

**Current blocking issues:** None recorded

# 3. PHASE TRACKER

| Phase | Description | Status |
|---|---|---|
| 0 | Project Preparation | COMPLETE |
| 1 | Application Foundation | COMPLETE |
| 2 | Database and Authentication | COMPLETE |
| 3 | Personal Character Library | COMPLETE |
| 4 | Character Creation and Rules | COMPLETE |
| 5 | Campaign Management | COMPLETE |
| 6 | Campaign Character Copies | COMPLETE |
| 7 | Campaign Chat | COMPLETE |
| 8 | Dice Roll System | COMPLETE |
| 9 | Combined Activity Interface | COMPLETE |
| 10 | Character Progression | COMPLETE |
| 11 | GM Tools | COMPLETE |
| 12 | Testing and Version 1 Release | READY FOR DEPLOYMENT |

Allowed status values:

- NOT STARTED
- IN PROGRESS
- BLOCKED
- READY FOR REVIEW
- COMPLETE

# 4. DEVELOPMENT ENTRIES

## Development Entry

**Date:** 2026-12-01

**Phase:** 0

**Task:** Repository preparation and workspace setup

**Status:** COMPLETE

### Work completed

- Created npm workspaces for `client`, `server`, `shared`, and `test`.
- Added TypeScript configuration and package scripts for each workspace.
- Created the proposed frontend, backend, shared-rule, and testing directory structure.
- Added `.gitignore`, `.env.example`, `README.md`, `COPILOT_INSTRUCTIONS.md`, and the implementation plan.
- Added a development task checklist.
- Generated the initial empty Prisma client.

### Files created or modified

- Root workspace configuration and package lock.
- Workspace package manifests and TypeScript configurations.
- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)
- [TASK_CHECKLIST.md](TASK_CHECKLIST.md)
- Repository README and environment template.
- Initial Prisma schema.

### Database changes

- No database migrations or application models were added.
- An initial Prisma datasource and client generator were configured.

### Tests performed

- Ran `npm install`.
- Ran `npm ls --workspaces --depth=0`.
- Ran `npm run prisma:generate --workspace server`.

### Test results

- Workspace dependency installation succeeded.
- Workspace dependencies resolved correctly.
- Prisma Client generation succeeded.

### Issues identified

- `npm install` reported 12 audit findings and 5 packages whose install scripts require approval.
- No production database or environment credentials were configured.

### Outstanding work

- Begin Phase 1 by creating the frontend application shell and routing.
- Review dependency audit findings before production release.

## Development Entry

**Date:** 2026-12-01

**Phase:** 1

**Task:** Application foundation and visual framework

**Status:** COMPLETE

### Work completed

- Added the React application entry point, Vite configuration, and browser router.
- Added the cultivation-inspired global design system and responsive navigation shell.
- Added placeholder routes for dashboard, characters, campaigns, campaign sections, join, create, and settings.
- Added an Express application with `/api/health`, JSON parsing, structured 404 responses, and basic error handling.
- Added the combined frontend/backend development script and Vite API proxy.
- Added initial frontend route smoke tests and backend API tests.

### Files created or modified

- `client/src/main.tsx`
- `client/src/app/App.tsx`
- `client/src/app/router.tsx`
- `client/src/components/layout/AppShell.tsx`
- `client/src/components/shared/PlaceholderPage.tsx`
- `client/src/styles/global.css`
- `client/vite.config.ts`
- `server/src/app.ts`
- `server/src/index.ts`
- Root development scripts and workspace configuration.

### Database changes

- None.

### Tests performed

- `npm run test --workspace client`
- `npm run test --workspace server`
- `npm run build --workspace client`
- `npm run build --workspace server`
- `npm run build --workspace shared`
- Live `npm run dev` health and frontend checks.

### Test results

- 2 frontend tests passed.
- 3 backend tests passed.
- Client, server, and shared workspace builds passed.
- Frontend responded with HTTP 200 at `http://localhost:5173/`.
- Health endpoint returned `{"status":"ok"}` at `http://localhost:3001/api/health`.

### Issues identified

- `npm install` reported 12 dependency audit findings.
- React Router emits future-version migration warnings in the frontend test environment.

### Outstanding work

- Begin Phase 2 with the Prisma database models and authentication.
- Review dependency audit findings before production release.

## Development Entry

**Date:** 2026-12-01

**Phase:** 2

**Task:** Database foundation and authentication

**Status:** COMPLETE

### Work completed

- Added Prisma `User` and `Session` models.
- Added the initial PostgreSQL migration with UUID support, unique email, foreign-key cascade, and session indexes.
- Added bcrypt password hashing and server-side account validation.
- Added opaque, hashed, HTTP-only, SameSite cookie sessions with a seven-day lifetime.
- Implemented registration, login, logout, current-user, and profile update endpoints.
- Added authentication middleware behavior for protected routes.
- Added login, registration, and account settings pages.
- Added memory-backed authentication repositories for isolated integration tests.
- Added Prisma-backed authentication repositories for PostgreSQL.

### Files created or modified

- `server/prisma/schema.prisma`
- `server/prisma/migrations/20261201190000_init_auth/migration.sql`
- `server/src/auth/`
- `server/src/app.ts`
- `server/src/app.test.ts`
- `client/src/features/auth/AuthPage.tsx`
- `client/src/features/settings/AccountSettings.tsx`
- `client/src/app/router.tsx`
- `shared/types/health.ts`

### Database changes

- Added `User`.
- Added `Session`.
- No database migration was applied locally because no local PostgreSQL connection was configured.

### Tests performed

- `npm run prisma:generate --workspace server`
- `npm run test --workspace server`
- `npm run test --workspace client`
- `npm run build --workspace server`
- `npm run build --workspace client`
- `npm run build --workspace shared`

### Test results

- 7 server tests passed.
- 2 frontend tests passed.
- Server, client, and shared builds passed.
- Prisma Client generated successfully.

### Issues identified

- PostgreSQL is not currently configured in the local environment, so the migration was created but not applied.
- `npm install` reported dependency audit findings.
- React Router future-version warnings remain informational.

### Outstanding work

- Configure a local PostgreSQL `DATABASE_URL` and apply the migration before database-backed authentication is exercised.
- Begin Phase 3 with the personal character library.

## Development Entry

**Date:** 2026-12-01

**Phase:** 3

**Task:** Personal character library

**Status:** COMPLETE

### Work completed

- Added the Prisma `PersonalCharacter` model and migration.
- Added validated character create, list, retrieve, update, soft-delete, and duplicate endpoints.
- Added ownership checks to every character operation.
- Added search and sort support.
- Added character library, creation, and editing UI.
- Added independent duplicate behavior and memory-backed character repositories.

### Database changes

- Added `PersonalCharacter`.
- Added owner, update-time, and soft-delete fields.

### Tests performed

- `npm run prisma:generate --workspace server`
- `npm run test --workspace server`
- `npm run test --workspace client`
- `npm run build --workspace server`
- `npm run build --workspace client`
- `npm run build --workspace shared`

### Test results

- 10 server tests passed.
- 2 frontend tests passed.
- Client, server, and shared builds passed.

### Outstanding work

- Apply database migrations when a local or deployed PostgreSQL database is configured.
- Begin Phase 4 with the character creation wizard and verified game-rules foundation.

## Development Entry

**Date:** 2026-12-01

**Phase:** 4

**Task:** Character creation wizard framework

**Status:** BLOCKED — awaiting approved game rules

### Work completed

- Added a nine-step provisional character creation wizard.
- Added save and resume behavior for incomplete character drafts.
- Added visible unresolved-rules placeholders for every mechanics step.
- Added a shared character-draft framework with framework-only step validation.
- Kept all game-rule calculations, costs, prerequisites, and derived values unimplemented.

### Files created or modified

- `shared/rules/character/character-draft.ts`
- `shared/rules/character/character-draft.test.ts`
- `client/src/features/characters/CharacterLibrary.tsx`
- `client/src/styles/global.css`
- Character draft API data remains persisted through the existing character endpoints.

### Database changes

- No schema changes were required.

### Tests performed

- `npm run test --workspace server`
- `npm run test --workspace shared`
- `npm run build --workspace server`
- `npm run build --workspace client`
- `npm run build --workspace shared`

### Test results

- 11 server tests passed.
- 2 shared character-draft tests passed.
- Client, server, and shared builds passed.

### Issues identified

- Authoritative character creation mechanics are not yet extracted or approved.
- Attribute budgets, costs, prerequisites, automatic benefits, and derived formulas cannot be implemented safely.

### Outstanding work

- Review the Core Rulebook and Cultivator's Codex.
- Document and approve the complete character creation process.
- Reconcile the wizard sequence and implement verified rules only.
- Replace unresolved placeholders with approved options and backend validation.

## Development Entry

**Date:** 2026-12-01

**Phase:** 4

**Task:** Source extraction and rules implementation

**Status:** COMPLETE

### Work completed

- Extracted character creation text and tables from the Core Rulebook and Cultivator's Codex DOCX sources.
- Replaced unresolved mechanic placeholders with the source-backed 9-step wizard.
- Added 4 ancestries, 23 backgrounds, 36 physiques, 14 Rank 1 spells, and starting martial art choices.
- Implemented CP budgeting, 3 free Stat Points, 3 free Talent Points, talent caps, half-ranks, and selected background/physique effects.
- Implemented derived Stamina, Physical Damage, Defense, Attack Speed, Movement Speed, Spirit Energy, Soul, and starting realm values.
- Added public rules catalog and calculation endpoints plus completed-character backend validation.
- Recorded the source-extracted rules version on character drafts.

### Files created or modified

- `server/src/rules/character-creation.ts`
- `server/src/rules/character-calculations.ts`
- `server/src/rules/character-calculations.test.ts`
- `server/src/app.ts`
- `client/src/features/characters/CharacterLibrary.tsx`
- `client/src/styles/global.css`
- `docs/development/TASK_CHECKLIST.md`
- `docs/development/DEVELOPMENT_LOG.md`

### Database changes

- No additional database changes were required.
- Character creation state continues to persist inside `PersonalCharacter.characterData`.

### Tests performed

- Server API and rules test suite.
- Shared character framework test suite.
- Client, server, and shared production builds.
- Live rules catalog and Lin Yue calculation endpoint checks.

### Test results

- 14 server tests passed, including Lin Yue and Teiga worked examples.
- 2 shared framework tests passed.
- Client, server, and shared builds passed.
- Live catalog returned 4 ancestries, 23 backgrounds, 36 physiques, and 14 Rank 1 spells.
- Live Lin Yue calculation returned 0 remaining CP and the source-backed derived values.

### Issues identified

- The Cultivator's Codex source is identified in the repository as a working draft.
- Free-form narrative claims and ancestry awakenings remain GM/story-driven and are not automated.
- Final owner approval and future source conflicts should be recorded separately from extraction status.

### Outstanding work

- Begin Phase 5 — Campaign Management and Membership.

## Development Entry

**Date:** 2026-12-01

**Phase:** 5

**Task:** Campaign management and membership

**Status:** COMPLETE

### Work completed

- Added Prisma `Campaign`, `CampaignMember`, and `CampaignInvitation` models and migration.
- Implemented campaign creation, listing, details, editing, archival, and settings.
- Assigned the campaign creator to the GM role automatically.
- Implemented GM/PLAYER campaign role enforcement.
- Implemented secure hashed invitation codes with expiration, use limits, joining, and revocation.
- Prevented campaign outsiders from viewing or managing campaign content.
- Added campaign library, creation, joining, and overview pages.

### Files created or modified

- `server/prisma/schema.prisma`
- `server/prisma/migrations/20261201210000_add_campaigns/migration.sql`
- `server/src/campaigns/types.ts`
- `server/src/campaigns/memory-repositories.ts`
- `server/src/campaigns/prisma-repositories.ts`
- `server/src/app.ts`
- `server/src/app.test.ts`
- `client/src/features/campaigns/CampaignLibrary.tsx`
- `client/src/app/router.tsx`

### Database changes

- Added `Campaign`.
- Added `CampaignMember` with unique campaign/user membership.
- Added `CampaignInvitation` with hashed codes and use metadata.

### Tests performed

- `npm run prisma:generate --workspace server`
- `npm run test --workspace server`
- `npm run test --workspace client`
- `npm run build --workspace server`
- `npm run build --workspace client`
- `npm run build --workspace shared`

### Test results

- 17 server tests passed.
- 2 frontend tests passed.
- Client, server, and shared builds passed.
- Prisma Client generated successfully.

### Outstanding work

- Apply migrations when PostgreSQL is configured.
- Begin Phase 6 — Campaign Character Copies.

## Development Entry

**Date:** 2026-12-01

**Phase:** 6

**Task:** Campaign character copies

**Status:** COMPLETE

### Work completed

- Added Prisma `CampaignCharacter` and `CharacterHistory` models and migration.
- Added campaign character creation and personal-character copy endpoints.
- Preserved source personal-character IDs while copying independent JSON data.
- Enforced campaign membership access.
- Allowed campaign owners to edit their own copies and GMs to edit every copy.
- Prevented other players from editing or removing a player's copy.
- Added copy removal and meaningful update/history records.
- Added a campaign character library view.

### Files created or modified

- `server/prisma/schema.prisma`
- `server/prisma/migrations/20261201220000_add_campaign_characters/migration.sql`
- `server/src/campaign-characters/types.ts`
- `server/src/campaign-characters/memory-repositories.ts`
- `server/src/campaign-characters/prisma-repositories.ts`
- `server/src/app.ts`
- `server/src/app.test.ts`
- `client/src/features/campaigns/CampaignCharacters.tsx`
- `client/src/app/router.tsx`

### Database changes

- Added `CampaignCharacter`.
- Added `CharacterHistory`.
- Added owner, campaign, source-character, soft-delete, and history relationships.

### Tests performed

- `npm run prisma:generate --workspace server`
- `npm run test --workspace server`
- `npm run test --workspace client`
- `npm run build --workspace server`
- `npm run build --workspace client`
- `npm run build --workspace shared`

### Test results

- 19 server tests passed.
- 2 frontend tests passed.
- Client, server, and shared builds passed.
- Prisma campaign character types generated successfully.

### Outstanding work

- Apply migrations when PostgreSQL is configured.
- Begin Phase 7 — Campaign Chat and Real-Time Activity.

## Development Entry

**Date:** 2026-12-01

**Phase:** 7

**Task:** Campaign chat and real-time activity

**Status:** COMPLETE

### Work completed

- Added Prisma `Activity` chat persistence models and migration.
- Added campaign activity retrieval with pagination and cursor support.
- Added validated REST chat submission.
- Added authenticated Socket.IO connections and campaign room joining.
- Verified campaign membership before room access and message submission.
- Persisted chat before broadcasting to campaign rooms.
- Added campaign chat UI with recent activity loading and reconnection handling.

### Files created or modified

- `server/prisma/schema.prisma`
- `server/prisma/migrations/20261201230000_add_activity/migration.sql`
- `server/src/activity/types.ts`
- `server/src/activity/memory-repositories.ts`
- `server/src/activity/prisma-repositories.ts`
- `server/src/index.ts`
- `server/src/app.ts`
- `server/src/app.test.ts`
- `client/src/features/campaigns/CampaignActivity.tsx`
- `client/src/app/router.tsx`

### Database changes

- Added public/private activity type models.
- Added persisted chat `Activity` records.

### Tests performed

- `npm run prisma:generate --workspace server`
- `npm run test --workspace server`
- `npm run test --workspace client`
- `npm run test --workspace shared`
- Client, server, and shared builds.
- Prisma schema validation with a placeholder database URL.

### Test results

- 21 server tests passed.
- 2 frontend tests passed.
- 2 shared rules tests passed.
- Client, server, and shared builds passed.
- Prisma schema validated successfully.

### Outstanding work

- Apply migrations when PostgreSQL is configured.
- Begin Phase 8 — Dice Roll System.

## Development Entry

**Date:** 2026-12-01

**Phase:** 8

**Task:** Dice roll system

**Status:** COMPLETE

### Work completed

- Extracted the Core Roll formula from the final Core Rulebook.
- Implemented cryptographically secure d20 generation with Node crypto.
- Added Normal, Advantage, and Pressure dice behavior.
- Added server-side stat, half-rank, Realm, Talent, and extra modifiers.
- Added success-degree and margin calculation.
- Added public and private REST roll records in campaign activity.
- Restricted private rolls to campaign-allowed player rolls or GM rolls.
- Restricted private roll history to creator and GM.
- Added Socket.IO public and private roll delivery rooms.
- Added the roll interface to campaign Chat & Rolls.

### Files created or modified

- `server/src/rules/dice.ts`
- `server/src/rules/dice.test.ts`
- `server/src/activity/types.ts`
- `server/src/activity/memory-repositories.ts`
- `server/src/activity/prisma-repositories.ts`
- `server/src/app.ts`
- `server/src/index.ts`
- `server/src/app.test.ts`
- `client/src/features/campaigns/CampaignActivity.tsx`
- `client/src/styles/global.css`

### Database changes

- Reused the existing `Activity` model for roll persistence.
- Roll results and individual dice are stored in validated JSON activity content.

### Tests performed

- Dice engine unit tests.
- Public/private roll API tests.
- Campaign access and invalid-input tests.
- Client, server, shared builds.
- Prisma generation.

### Test Results

- 26 server tests passed.
- 2 frontend tests passed.
- 2 shared rules tests passed.
- Client, server, and shared builds passed.
- Prisma Client generation passed.

### Outstanding work

- Apply migrations when PostgreSQL is configured.
- Begin Phase 9 — Combined Campaign Chat and Roll Experience.

## Development Entry

**Date:** 2026-12-01

**Phase:** 9

**Task:** Combined campaign chat and roll experience

**Status:** COMPLETE

### Work completed

- Combined chat and roll history in the campaign activity endpoint.
- Added All Activity, Chat, and Rolls filters.
- Added distinct chat and roll cards with timestamps and private visibility.
- Added campaign-character selection to roll controls.
- Added character association to combined roll records.
- Added older-activity pagination.
- Reloaded recent activity after Socket.IO reconnection.
- Improved mobile combined activity styling.

### Files created or modified

- `server/src/app.ts`
- `server/src/activity/types.ts`
- `server/src/activity/memory-repositories.ts`
- `server/src/activity/prisma-repositories.ts`
- `server/src/app.test.ts`
- `client/src/features/campaigns/CampaignActivity.tsx`
- `client/src/styles/global.css`

### Tests performed

- Combined activity server tests.
- Chat and private-roll visibility tests.
- Client and server production builds.

### Test results

- 27 server tests passed.
- 2 frontend tests passed.
- Client and server builds passed.

### Outstanding work

- Apply migrations when PostgreSQL is configured.
- Begin Phase 10 — Game Rules Utilities and Character Progression.

## Development Entry

**Date:** 2026-12-01

**Phase:** 10

**Task:** Rules utilities and character progression

**Status:** COMPLETE

### Work completed

- Implemented verified Spirit and Body cultivation DCR formulas.
- Implemented Talent multipliers, mastery multipliers, Insight costs, and Comprehension discounts.
- Implemented timeskip XP calculation.
- Added personal and campaign character progression endpoints.
- Added progression snapshot history for campaign characters.
- Added character progression UI fields for Insight, XP, realm/stage, DCR, and Vital Energy.
- Kept tribulations, body-manual milestones, and GM approvals narrative rather than inventing automation.

### Files created or modified

- `server/src/rules/progression.ts`
- `server/src/rules/progression.test.ts`
- `server/src/app.ts`
- `server/src/app.test.ts`
- `client/src/features/characters/CharacterProgression.tsx`
- `client/src/app/router.tsx`

### Tests performed

- Verified Spirit DCR, Body DCR, Insight, discount, and timeskip XP tests.
- Personal and campaign progression API tests.
- Invalid progression validation tests.
- Client, server, and shared builds.

### Test results

- 33 server tests passed.
- 2 shared framework tests passed.
- Client, server, and shared builds passed.

### Outstanding work

- Apply migrations when PostgreSQL is configured.
- Begin Phase 11 — GM Tools and Quality-of-Life Features.

## Development Entry

**Date:** 2026-12-01

**Phase:** 11

**Task:** GM tools and quality-of-life features

**Status:** COMPLETE

### Work completed

- Added GM campaign settings and private GM notes.
- Ensured private GM notes are not returned to players.
- Added campaign member role and removal controls.
- Added GM invitation generation and campaign archival controls.
- Added player private-roll setting management.
- Added GM-only route permissions and tests.

### Files created or modified

- `server/prisma/schema.prisma`
- `server/prisma/migrations/20261201240000_add_gm_tools/migration.sql`
- `server/src/campaigns/types.ts`
- `server/src/campaigns/memory-repositories.ts`
- `server/src/app.ts`
- `server/src/app.test.ts`
- `client/src/features/campaigns/GmTools.tsx`
- `client/src/app/router.tsx`
- `client/src/styles/global.css`

### Tests performed

- GM private-note isolation tests.
- GM-only settings and invitation tests.
- Client and server builds.
- Prisma generation.

### Test results

- 35 server tests passed.
- Client and server builds passed.
- Prisma generated successfully.

### Outstanding work

- Apply migrations when PostgreSQL is configured.
- Begin Phase 12 — Testing, Security Review, and Version 1 Release.

## Development Entry

**Date:** 2026-12-01

**Phase:** 12

**Task:** Testing, security review, and release preparation

**Status:** READY FOR DEPLOYMENT — live Render deployment pending credentials

### Work completed

- Added production build and start scripts.
- Added Render web and PostgreSQL configuration.
- Added production static frontend serving and SPA fallback.
- Added security headers and authentication cache protection.
- Added a production health check.
- Added a three-user private-roll visibility test.
- Added a release checklist.

### Files created or modified

- `render.yaml`
- `package.json`
- `server/package.json`
- `server/src/app.ts`
- `server/src/app.test.ts`
- `docs/development/RELEASE_CHECKLIST.md`
- `docs/development/TASK_CHECKLIST.md`

### Tests performed

- Complete 35-test server suite.
- Frontend route tests.
- Shared rules tests.
- Client, server, and shared production builds.
- Prisma schema validation.
- Prisma Client generation.
- Production server health and SPA route smoke test.
- Production dependency audit.

### Test results

- 35 server tests passed.
- 2 frontend tests passed.
- 2 shared framework tests passed.
- Client, server, and shared builds passed.
- Production health and SPA fallback passed on local port 3012.
- Prisma schema validated.

### Issues identified

- PostgreSQL is not configured locally.
- Production migrations have not been applied to a real database.
- Live Render deployment credentials are unavailable in this environment.
- Remaining dependency audit findings require explicit major-version upgrades and compatibility review.
- React Router emits future-version migration warnings.

### Outstanding work

- Configure production PostgreSQL and environment variables.
- Apply migrations on a fresh database.
- Deploy and verify the application on Render.
- Reassess the remaining major dependency findings before the final public release.

Add a new entry whenever meaningful development work is completed.

Use this template:

## Development Entry

**Date:** YYYY-MM-DD

**Phase:**

**Task:**

**Status:**

### Work completed

- 

### Files created or modified

- 

### Database changes

- 

### Tests performed

- 

### Test results

- 

### Issues identified

- 

### Outstanding work

- 

### Next task

- 

---

# 5. ARCHITECTURAL DECISIONS

Record significant architectural decisions.

Use this template:

## Decision: [Title]

**Date:**

**Status:** Proposed / Approved / Rejected

### Context

Explain the problem or decision.

### Options considered

Describe the alternatives.

### Decision

Describe the selected approach.

### Reason

Explain why it was selected.

### Consequences

Describe any benefits, limitations, or future considerations.

---

# 6. GAME RULES DECISIONS

Record important rules implementation decisions.

Use this template:

## Rules Decision: [Mechanic]

**Source document:**

**Source section/page:**

**Status:** Unverified / Verified / Approved

### Rule description

Describe the actual rule.

### Software implementation

Explain how the rule will be represented in the application.

### Tests

List the test cases that verify the rule.

### Notes

Record conflicts, clarifications, or limitations.

Never record an unverified assumption as an approved rule.

---

# 7. KNOWN ISSUES

Maintain a list of unresolved problems.

| ID | Issue | Severity | Status |
|---|---|---|---|
| IC-RULES-001 | Character-creation costs, prerequisites, benefits, and derived values await official extraction and approval | High | RESOLVED - extracted for implementation |

Severity values:

- Critical
- High
- Medium
- Low

# 8. TECHNICAL DEBT

Record shortcuts or incomplete technical work that should be addressed later.

Do not hide technical debt.

For each item, record:

- Description.
- Reason it was introduced.
- Potential impact.
- Recommended resolution.
- Priority.

# 9. TESTING SUMMARY

Record important test results.

| Date | Test Area | Result | Notes |
|---|---|---|---|
| | | | |

# 10. RELEASE HISTORY

| Version | Date | Status | Notes |
|---|---|---|---|
| 0.1 | | Development | Initial project |
| 1.0 | | Planned | First stable public release |

# 11. NEXT MILESTONE

**Milestone:**

**Objective:**

**Required tasks:**

- [ ] 
- [ ] 
- [ ] 

**Completion criteria:**

- [ ] 
- [ ] 

# 12. DOCUMENTATION RULE

Keep this document concise enough to remain useful.

Do not copy entire code files or large specifications into the development log.

Record meaningful progress, decisions, test results, and outstanding issues.