# Development Task Checklist

## Phase 0 - Project Preparation

- [x] Inspect the existing repository
- [x] Identify existing code and configuration
- [x] Create the project implementation plan
- [x] Create the initial repository structure
- [x] Document the selected technology stack
- [x] Create an environment variable template
- [x] Establish coding conventions
- [x] Create a development README
- [x] Verify local installation
- [x] Mark Phase 0 complete

## Phase 1 - Application Foundation

- [x] Create the frontend application shell
- [x] Add routing
- [x] Create the main layout and responsive navigation
- [x] Add foundational styling
- [x] Create the Express API and health endpoint
- [x] Configure frontend/backend development proxy
- [x] Add initial frontend and backend tests

## Phase 2 - Database and Authentication

- [x] Define the database models
- [x] Add the initial authentication migration
- [x] Implement registration and login
- [x] Add persistent opaque session authentication
- [x] Add protected API routes
- [x] Add account profile update
- [x] Add authentication UI
- [x] Add authentication tests

## Phase 3 - Personal Character Library

- [x] Implement personal character CRUD
- [x] Add character duplication and deletion
- [x] Enforce character ownership
- [x] Add searching and sorting
- [x] Add library UI and tests

## Phase 4 - Character Creation and Game Rules
- [x] Extract character creation rules from the source DOCX files
- [x] Reconcile the wizard with the Core Rulebook and Cultivator's Codex
- [x] Implement draft save and resume
- [x] Implement CP, free allocation, and option validation
- [x] Add Codex ancestry, background, and physique catalogs
- [x] Add automatic stat and talent effects
- [x] Add derived-value calculations
- [x] Add starting kit and cultivation path choices
- [x] Add worked-example and ownership tests

## Phase 5 - Campaign Management
- [x] Implement campaign CRUD and archival
- [x] Implement memberships and GM/PLAYER roles
- [x] Implement invitation creation, inspection, joining, use limits, and revocation
- [x] Enforce campaign access and GM management permissions
- [x] Add campaign UI and permission tests

## Phase 6 - Campaign Character Copies
- [x] Add the campaign character and history models
- [x] Implement campaign character creation and personal-character copying
- [x] Add independent campaign copy records
- [x] Enforce member, owner, and GM edit permissions
- [x] Add character removal and history
- [x] Add copy isolation and cross-player tests

## Phase 7 - Campaign Chat
- [x] Add campaign activity and chat persistence
- [x] Add Socket.IO server room handling
- [x] Authenticate socket users and verify campaign membership
- [x] Add REST activity pagination and chat submission
- [x] Add campaign chat UI and reconnection handling
- [x] Add chat validation and member isolation tests

## Phase 8 - Dice Roll System
- [x] Extract and document the Core Roll formula
- [x] Implement cryptographically secure server-side d20 generation
- [x] Add Advantage and Pressure handling
- [x] Apply stat, half-rank, realm, Talent, and extra modifiers
- [x] Persist public and private roll records
- [x] Restrict private rolls to creator and GM
- [x] Add public/private roll delivery UI
- [x] Add calculation, validation, and private-roll tests

## Phase 9 - Combined Activity
- [x] Combine chat and roll history in one activity endpoint
- [x] Add All Activity, Chat, and Rolls filters
- [x] Distinguish chat and roll cards
- [x] Display roll visibility and character selection
- [x] Add older-activity pagination
- [x] Reload recent activity after Socket.IO reconnection
- [x] Add mobile combined activity styling

## Phase 10 - Rules Utilities and Progression
- [x] Implement spirit and body DCR calculations
- [x] Implement verified Talent multipliers and Insight costs
- [x] Implement Comprehension discounts and timeskip XP
- [x] Add personal and campaign progression APIs
- [x] Record progression snapshots in character history
- [x] Add a character progression UI
- [x] Leave tribulations and body-material milestones GM-controlled

## Phase 11 - GM Tools
- [x] Add GM campaign member management
- [x] Add GM-only campaign settings
- [x] Add private GM notes
- [x] Add GM invitation generation
- [x] Preserve player private-roll setting controls
- [x] Add GM permission tests

## Phase 12 - Release
- [x] Run full server test suite
- [x] Run frontend and shared tests
- [x] Run production workspace builds
- [x] Validate Prisma schema
- [x] Add Render configuration
- [x] Verify production health and SPA fallback locally
- [ ] Configure production PostgreSQL
- [ ] Apply migrations in production
- [ ] Deploy and verify on Render

## Phase 6 - Campaign Character Copies

- [ ] Implement independent campaign character copies
- [ ] Verify copy isolation
- [ ] Enforce player and GM edit permissions

## Phase 7 - Campaign Chat

- [ ] Implement persisted campaign chat
- [ ] Implement authenticated Socket.IO rooms
- [ ] Add reconnect and activity recovery

## Phase 8 - Dice Rolls

- [ ] Extract and verify Core Rulebook roll mechanics
- [ ] Implement server-side roll generation
- [ ] Implement public and private roll delivery
- [ ] Add private-roll security tests

## Phase 9 - Combined Activity

- [ ] Combine chat and rolls
- [ ] Add activity filters and pagination
- [ ] Add responsive mobile presentation

## Phase 10 - Character Progression

- [ ] Implement only verified progression mechanics
- [ ] Implement body-cultivation utilities when verified

## Phase 11 - GM Tools

- [ ] Add approved GM quality-of-life features

## Phase 12 - Release

- [ ] Complete functional testing
- [ ] Complete security testing
- [ ] Complete database and deployment testing
- [ ] Prepare the Render deployment
