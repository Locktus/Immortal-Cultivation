# IMMORTAL CULTIVATION
# GitHub Copilot Agent Instructions

**Project:** Immortal Cultivation â€” Online Tabletop Roleplaying Game Platform  
**Document:** Main Development Instructions  
**Version:** 1.0  
**Status:** Initial Development Blueprint  
**Target Hosting:** Render  
**Repository Instruction:** Save this file as `COPILOT_INSTRUCTIONS.md` in the root of the repository. `Instructions.md` is a thin alias (P0.21); **canonical is `COPILOT_INSTRUCTIONS.md`.** Rules conflicts: `docs/game_rules/CONFLICT_REGISTER.md`. Body Cultivator Manual is **playtest**; Cultivator's Codex governs over Core; Body governs body; **nothing invented.**

---

# 1. YOUR ROLE AND PRIMARY OBJECTIVE

You are the lead software developer responsible for implementing the Immortal Cultivation web application.

Your task is to build a lightweight, reliable, secure, and maintainable web application that allows players and Game Masters (GMs) to manage characters, campaigns, conversations, and dice rolls for the tabletop roleplaying game **Immortal Cultivation**.

You must implement the application incrementally, following the development phases in this document.

Do not attempt to implement the entire application in one operation.

The project is intended to be developed by a single hobbyist using GitHub Copilot Agent and hosted on Render. Therefore:

- Prefer straightforward solutions over unnecessarily complicated architectures.
- Avoid enterprise-level infrastructure and unnecessary services.
- Keep hosting and operating costs as low as reasonably possible.
- Prioritise maintainability and ease of development.
- Make the application responsive so that it works on desktop, tablet, and mobile.
- Use secure practices even though this is a hobby project.
- Build a working application rather than a collection of disconnected mock-ups.

## 1.1 Your development responsibilities

You are expected to:

1. Create and maintain the project structure.
2. Implement the frontend and backend.
3. Design and maintain the database.
4. Implement authentication and authorisation.
5. Build character management and character creation.
6. Build campaign management.
7. Implement real-time campaign chat and dice rolls.
8. Integrate the actual Immortal Cultivation game rules when their specifications are available.
9. Write and maintain automated tests.
10. Prepare the application for deployment to Render.
11. Document important architectural decisions and development instructions.

## 1.2 Fundamental development rule

**Never invent Immortal Cultivation game mechanics.**

The application must implement the rules supplied in the game's official documents and subsequently approved rules specifications.

If a game mechanic, calculation, prerequisite, cost, or interaction is unclear:

- Do not guess.
- Do not silently introduce a rule.
- Do not create a formula based on assumptions.
- Identify the missing information.
- Implement the surrounding system in a way that allows the missing mechanic to be added later.
- Ask the project owner for clarification when necessary.

A functional placeholder is acceptable during development, provided it is clearly identified as a placeholder and cannot be mistaken for an official game rule.

---

# 2. PROJECT OVERVIEW

Immortal Cultivation is a tabletop roleplaying game inspired by Chinese cultivation fantasy.

The website will provide a central location where players can manage their characters and participate in campaigns.

The application should eventually support:

- User registration and login.
- Personal character libraries.
- Campaign creation and management.
- Campaign invitations.
- Campaign-specific character copies.
- Guided character creation.
- Editable character sheets.
- Character progression and history.
- Shared campaign chat.
- Shared dice roll feeds.
- Public and private rolls.
- Game Master management tools.
- Cultivation progression and other game-specific utilities.

The first public release should focus on the core experience: managing characters, creating campaigns, and playing together through chat and rolls.

Do not prioritise advanced features until the foundational systems are complete.

## 2.1 Primary user roles

There are two primary roles within a campaign:

### Game Master (GM)

The GM manages the campaign.

A GM should be able to:

- Create and configure a campaign.
- Invite players.
- View campaign members.
- Remove players from a campaign.
- View all campaign characters.
- Edit all campaign characters.
- Participate in campaign chat.
- Make public and private rolls.
- View private rolls made by campaign players.
- Manage campaign settings.

### Player

A player participates in a campaign.

A player should be able to:

- Join campaigns through invitations.
- View campaign information.
- Add a character from their personal library.
- Create a new character for a campaign.
- Edit their own campaign characters.
- View other campaign characters.
- Participate in campaign chat.
- Make public and private rolls, subject to campaign settings.
- View public rolls.
- View their own private rolls.

A user may be a GM in one campaign and a player in another.

Campaign roles must therefore be assigned per campaign, not globally.

---

# 3. TECHNOLOGY STACK

Use the following technology stack unless a significant technical limitation requires a change.

If a change is necessary, explain the reason and request approval before replacing a major technology.

## 3.1 Frontend

- React
- TypeScript
- Vite
- React Router
- CSS Modules or a similarly lightweight styling approach

The frontend should be a single-page application.

Use reusable components and keep application logic separate from presentation.

Avoid unnecessary UI libraries unless they provide a clear benefit.

## 3.2 Backend

- Node.js
- TypeScript
- Express

The backend should expose a REST API for ordinary application operations.

Use Socket.IO for real-time campaign communication.

Keep business logic separate from route handlers.

## 3.3 Database

- PostgreSQL
- Prisma ORM

Use database migrations for schema changes.

PostgreSQL is the persistent source of truth for all important application data.

Do not rely on local files for persistent user data.

## 3.4 Real-time communication

- Socket.IO

Use authenticated campaign-specific rooms.

Users must be verified as campaign members before joining a campaign room.

All important messages and rolls must be saved to PostgreSQL before being broadcast to connected users.

## 3.5 Testing

Use:

- Vitest for unit tests.
- React Testing Library for frontend component tests.
- Supertest for API integration tests.
- Playwright for important end-to-end user journeys.

Do not leave important application functionality entirely untested.

## 3.6 Hosting

The application will be deployed to Render.

The intended deployment should consist of:

- A web service running the application.
- A PostgreSQL database.
- Environment variables for configuration and secrets.

The architecture should support serving the compiled frontend from the backend in production, if this simplifies deployment.

Do not assume that the local filesystem is persistent on Render.

Do not hardcode hosting credentials, database credentials, API keys, or secrets.

Verify current Render deployment requirements when preparing the production configuration.

---

# 4. HIGH-LEVEL APPLICATION ARCHITECTURE

Use a simple client-server architecture.

The React frontend communicates with the Express backend through REST endpoints and Socket.IO.

The backend validates requests, enforces permissions, applies game logic, and communicates with PostgreSQL.

## 4.1 Architecture diagram

```mermaid
flowchart TD
    U[Player or Game Master]
    FE[React Frontend]
    API[Express REST API]
    SOCKET[Socket.IO Server]
    AUTH[Authentication and Permissions]
    LOGIC[Application and Game Logic]
    DB[(PostgreSQL Database)]

    U --> FE
    FE --> API
    FE <--> SOCKET

    API --> AUTH
    SOCKET --> AUTH

    AUTH --> LOGIC
    LOGIC --> DB

    DB --> LOGIC
    LOGIC --> API
    LOGIC --> SOCKET
```

## 4.2 Architectural principles

1. The frontend must never be trusted to enforce permissions.
2. All important operations must be validated by the backend.
3. The database is the source of truth.
4. The frontend must not be responsible for generating trusted dice results.
5. Private information must never be sent to unauthorised users.
6. Character calculations should be centralised in reusable game logic modules.
7. Game rules should be separated from UI components.
8. The application must remain usable if a user temporarily disconnects from Socket.IO.
9. Real-time events must be recoverable from persisted database records.
10. The system should be modular enough to add future features without rebuilding its foundations.

---

# 5. VISUAL DESIGN AND USER EXPERIENCE

The website should have a cultivation-fantasy aesthetic.

The visual design should evoke an elegant cultivation sect, ancient manuscript, or mystical pavilion rather than a generic modern dashboard.

However, usability is more important than decorative effects.

## 5.1 Visual identity

Use the following general palette:

| Element | Suggested appearance |
|---|---|
| Main background | Dark charcoal or ink black |
| Secondary background | Slightly lighter charcoal |
| Primary accent | Antique gold |
| Secondary accent | Muted jade green |
| Main text | Warm off-white |
| Secondary text | Muted grey |
| Borders | Subtle dark gold or grey |
| Warnings | Muted amber |
| Errors | Muted red |
| Success | Muted jade |

Use CSS variables for colours and design tokens.

Do not scatter hardcoded colour values throughout the application.

## 5.2 Typography

Use:

- Elegant serif typography for major headings.
- A readable modern font for normal interface text.
- Clear font sizes and spacing.
- Consistent heading hierarchy.

## 5.3 Decorative elements

Possible decorative details include:

- Subtle cloud patterns.
- Ink-like textures.
- Thin gold borders.
- Restrained Chinese-inspired ornamentation.
- Sect-inspired symbols.
- Elegant dividers.

Avoid excessive animation, large decorative images, and visual effects that interfere with loading speed or readability.

## 5.4 Responsive design

The application must work on:

- Desktop browsers.
- Tablets.
- Mobile browsers.

On mobile:

- Navigation should collapse into a usable menu.
- Character sheets should become vertically arranged.
- Tables should adapt to narrow screens.
- Chat and roll feeds should remain usable.
- Buttons and inputs should have appropriate touch targets.

## 5.5 Main navigation

The main navigation should contain:

- Dashboard
- My Characters
- My Campaigns
- Create Campaign
- Join Campaign
- Account Settings

## 5.6 Campaign navigation

Inside a campaign, provide:

- Overview
- Characters
- Chat & Rolls
- Members
- Settings

---

# 6. CORE APPLICATION FUNCTIONALITY

This section defines the expected behaviour of the main systems.

The implementation phases later in this document specify when each feature should be built.

## 6.1 User accounts

Users must be able to:

- Register.
- Log in.
- Log out.
- View their profile.
- Update basic account information.
- Maintain their own characters and campaigns.

Use secure password hashing.

Use secure session handling.

Do not store plaintext passwords.

Authentication must be required for all private application operations.

## 6.2 Personal character library

Each user has a personal character library.

A user can:

- Create characters.
- View characters.
- Edit characters.
- Duplicate characters.
- Delete characters.
- Search and sort characters.
- View character summaries.
- See whether a character is assigned to any campaigns.

A personal character is owned by its creator.

The library should be independent of campaigns.

## 6.3 Campaign-specific characters

A personal character can be added to a campaign.

When a character is added to a campaign, the application must create an independent copy.

This is an important design requirement.

For example:

```mermaid
flowchart TD
    A[Personal Character: Han Wei]

    A --> B[Campaign Copy: Campaign A]
    A --> C[Campaign Copy: Campaign B]

    B --> D[Edits in Campaign A]
    C --> E[Edits in Campaign B]

    D -. No effect .-> A
    E -. No effect .-> A
    D -. No effect .-> C
```

Rules:

1. The personal character remains independent.
2. Editing a campaign character must not change the personal original.
3. Editing one campaign copy must not change copies in other campaigns.
4. Deleting a campaign copy must not delete the personal original.
5. Deleting a personal character must not delete existing campaign copies.
6. The source personal character ID may be retained for reference.
7. A campaign character must have its own independent character data and history.

A player may have different versions of the same character in different campaigns.

## 6.4 Character ownership and editing permissions

| Operation | Player | GM |
|---|---|---|
| View own campaign character | Yes | Yes |
| Edit own campaign character | Yes | Yes |
| View another player's character | Yes | Yes |
| Edit another player's character | No | Yes |
| Delete own campaign character | Subject to campaign rules | Yes |
| Manage campaign characters | No | Yes |

All permissions must be checked on the backend.

The frontend may hide unavailable controls, but hiding controls is not a security measure.

## 6.5 Campaign management

A user can create a campaign and automatically become its GM.

Campaigns should have:

- Campaign name.
- Description.
- Optional campaign image.
- GM.
- Members.
- Creation date.
- Campaign settings.
- Invitation system.
- Campaign activity.

A campaign owner should be able to:

- Invite players.
- Revoke invitations.
- Remove players.
- Promote a member to GM where appropriate.
- Change campaign settings.
- View campaign characters.
- Manage campaign activity.

A campaign must support multiple players.

A user may belong to multiple campaigns.

## 6.6 Campaign invitations

Implement a secure invitation system.

The GM should be able to generate an invitation link or code.

Invitation requirements:

- Unique, difficult-to-guess codes.
- Expiration support.
- Revocation support.
- One-time or reusable invitations according to campaign settings.
- Server-side validation.
- Prevention of unauthorised campaign access.

Do not expose internal database IDs as invitation secrets.

## 6.7 Campaign chat

Each campaign has a shared chat.

Players and GMs can:

- Send messages.
- View previous messages.
- See message timestamps.
- See the sender.
- See whether a sender is the GM.
- Receive new messages in real time.

Chat messages must be persisted in PostgreSQL.

The application should recover recent messages after a user reconnects.

## 6.8 Shared roll space

Each campaign has a shared roll feed.

Users can make rolls from the campaign interface.

A roll should support:

- The user making the roll.
- The selected character, if applicable.
- Roll type.
- Description.
- Dice expression or roll configuration.
- Applicable modifiers.
- Result.
- Visibility.
- Timestamp.

The exact dice rules must be implemented from the official Core Rulebook and an approved Game Rules Data Specification.

Do not invent the Core Roll formula.

The backend must generate and validate trusted dice results.

Never accept a final dice result supplied by the browser as authoritative.

### Roll visibility

Each roll must have a visibility setting.

The initial options are:

- Public.
- Private.

Public rolls are visible to all campaign members.

Private rolls are visible only to:

- The user who made the roll.
- The campaign GM.

The backend must enforce this rule.

Private roll data must not be broadcast to unauthorised Socket.IO clients.

A user must not be able to change the visibility of another user's roll.

The GM should be able to make private rolls.

Players may make private rolls if the campaign permits it.

## 6.9 Combined campaign activity feed

Chat messages and dice rolls should appear in a shared campaign activity interface.

Provide filters:

- All Activity
- Chat
- Rolls

The interface should make chat messages and rolls visually distinguishable.

The activity feed should support:

- New real-time activity.
- Historical activity.
- Timestamps.
- Sender identification.
- Character identification where relevant.
- Public/private visibility indicators where appropriate.

Private activity must only appear for authorised users.

## 6.10 Character creation wizard

Character creation should be a guided, step-by-step process.

The wizard should eventually cover the following areas:

1. Identity
2. Background
3. Physique
4. Attributes
5. Talents
6. Cultivation
7. Techniques and Manuals
8. Equipment
9. Review and Validation

This is a provisional interface sequence.

Before implementing actual character creation rules, reconcile the sequence with the official Cultivator's Codex and any approved character creation specification.

The wizard should:

- Show the user's current step.
- Allow navigation between completed steps.
- Save progress.
- Allow the user to return later.
- Display available choices.
- Show prerequisites.
- Track point expenditure.
- Display remaining points.
- Apply automatic benefits where defined.
- Recalculate dependent values when appropriate.
- Validate the completed character on the backend.

The wizard must not hardcode game mechanics directly into React components.

Use a separate rules/configuration layer.

## 6.11 Character sheets

Character sheets should be readable and organised.

The exact fields must be determined by the official game rules.

The interface should be modular so that sections can be added or changed without rebuilding the entire character sheet.

Potential sections include:

- Identity.
- Background.
- Attributes.
- Talents.
- Physique.
- Cultivation.
- Techniques.
- Manuals.
- Equipment.
- Resources.
- Character history.

Do not assume that every potential section is a confirmed game mechanic.

---

# 7. GAME RULES AND DOCUMENT AUTHORITY

The application must use the official Immortal Cultivation rules as its source of truth.

The relevant game documents include:

1. **Immortal Cultivation Core Rulebook**
2. **Cultivator's Codex**
3. **The Pavilion**
4. **Body Cultivator Manual**

The Body Cultivator Manual is a playtest document and governs body cultivation where it conflicts with the Core Rulebook's body cultivation rules.

The other documents may also change during development.

## 7.1 Rules authority

When implementing a mechanic, use the following authority:

- Core Rulebook: general system rules.
- Cultivator's Codex: character creation and character options, subject to the Core Rulebook.
- The Pavilion: available techniques, martial arts, spells, and related catalogue content.
- Body Cultivator Manual: body cultivation rules where it supersedes the Core Rulebook.

If two sources conflict and no authority is established, flag the conflict for the project owner.

## 7.2 Rules must be separated from application code

Do not put large lists of character options, techniques, backgrounds, talents, or cultivation rules directly into frontend components.

Use dedicated rules modules or structured data files.

For example:

```text
src/
  shared/
    rules/
      character/
      attributes/
      talents/
      backgrounds/
      physiques/
      cultivation/
      techniques/
      body-cultivation/
      dice/
```

The exact structure may be adjusted as the project grows.

## 7.3 Rules data specification

Before implementing detailed character calculations, create a separate Game Rules Data Specification.

This specification should define:

- Character fields.
- Attribute calculations.
- Point expenditure.
- Talent selection.
- Background benefits.
- Physique benefits.
- Cultivation ranks.
- Technique requirements.
- Dice and roll calculations.
- Character validation.
- Body cultivation progression.
- Other relevant mechanics.

Do not implement uncertain calculations until they are documented and approved.

## 7.4 Rules versioning

The application should be designed to accommodate future changes to the game rules.

Where practical, record the rules version used when a character is created or substantially updated.

Do not silently change existing character data when a rules update is introduced.

A future migration or recalculation should be deliberate and reviewable.

---

# 8. DATABASE DESIGN

Use PostgreSQL through Prisma.

Use UUIDs as primary keys.

Use foreign keys and appropriate indexes.

Avoid unnecessary duplication of important data.

## 8.1 Initial database entities

The initial database should contain the following entities:

### User

Stores account information.

Suggested fields:

- id
- email
- username
- passwordHash
- createdAt
- updatedAt

### Campaign

Stores campaign information.

Suggested fields:

- id
- name
- description
- ownerId
- createdAt
- updatedAt

### CampaignMember

Connects users to campaigns.

Suggested fields:

- id
- campaignId
- userId
- role
- joinedAt

The combination of campaignId and userId must be unique.

### PersonalCharacter

Stores a character in the user's personal library.

Suggested fields:

- id
- ownerId
- name
- characterData
- createdAt
- updatedAt

### CampaignCharacter

Stores an independent character copy inside a campaign.

Suggested fields:

- id
- campaignId
- ownerId
- sourcePersonalCharacterId
- name
- characterData
- createdAt
- updatedAt

The sourcePersonalCharacterId may be null if the character was created directly inside the campaign.

### Invitation

Stores campaign invitations.

Suggested fields:

- id
- campaignId
- codeHash
- createdById
- expiresAt
- revokedAt
- maxUses
- useCount
- createdAt

### Activity

Stores campaign chat and rolls.

Suggested fields:

- id
- campaignId
- userId
- characterId
- type
- visibility
- content
- createdAt

Use structured content for rolls.

Do not rely on arbitrary, unvalidated client-generated JSON.

### CharacterHistory

Stores relevant character changes.

Suggested fields:

- id
- campaignCharacterId
- userId
- eventType
- description
- previousData
- newData
- createdAt

### CampaignSettings

Stores campaign configuration.

Suggested fields:

- id
- campaignId
- allowPlayerPrivateRolls
- otherSettings

Settings may be expanded as features are added.

## 8.2 Initial relationship diagram

```mermaid
erDiagram
    USER ||--o{ CAMPAIGN : owns
    USER ||--o{ CAMPAIGN_MEMBER : joins
    CAMPAIGN ||--o{ CAMPAIGN_MEMBER : contains

    USER ||--o{ PERSONAL_CHARACTER : owns

    CAMPAIGN ||--o{ CAMPAIGN_CHARACTER : contains
    USER ||--o{ CAMPAIGN_CHARACTER : controls

    PERSONAL_CHARACTER o|--o{ CAMPAIGN_CHARACTER : copied_from

    CAMPAIGN ||--o{ INVITATION : issues
    USER ||--o{ INVITATION : creates

    CAMPAIGN ||--o{ ACTIVITY : contains
    USER ||--o{ ACTIVITY : creates

    CAMPAIGN_CHARACTER o|--o{ ACTIVITY : referenced_by
    CAMPAIGN_CHARACTER ||--o{ CHARACTER_HISTORY : tracks
```

This is an initial logical model, not a requirement to implement every table immediately.

Review the relationships and constraints before creating migrations.

## 8.3 Database design principles

- Use appropriate indexes for frequently queried fields.
- Use database constraints where possible.
- Prevent duplicate campaign memberships.
- Prevent duplicate active membership records.
- Use transactions for operations that modify related records.
- Use migrations for all schema changes.
- Avoid deleting important data unintentionally.
- Consider soft deletion only where it provides a clear benefit.
- Keep JSONB character data structured and validated.

---

# 9. SECURITY REQUIREMENTS

Security must be implemented from the beginning, not added at the end.

## 9.1 Authentication

- Hash passwords securely.
- Use secure session or token handling.
- Protect authenticated routes.
- Implement logout correctly.
- Do not expose passwords or password hashes through API responses.
- Use secure cookies in production where applicable.
- Configure appropriate CSRF protection if using cookie-based authentication.

## 9.2 Authorisation

Every protected operation must check the user's permissions on the backend.

Examples:

- Only campaign members can access campaign information.
- Only the GM can manage campaign settings.
- Players can edit their own campaign characters.
- GMs can edit all campaign characters.
- Only authorised users can access private rolls.

Never trust a user ID, campaign ID, or role supplied by the frontend without verifying it.

## 9.3 Input validation

Validate all incoming data.

Use a schema validation library such as Zod.

Validate:

- Registration data.
- Login data.
- Character updates.
- Campaign creation.
- Invitations.
- Chat messages.
- Dice expressions.
- Roll requests.
- Campaign settings.

## 9.4 Real-time security

Socket.IO must use authenticated connections.

Before joining a campaign room:

1. Verify the user's identity.
2. Verify campaign membership.
3. Verify the user's permissions.
4. Join the appropriate room.

Never broadcast private rolls to the general campaign room.

## 9.5 Dice security

The server must:

- Validate the requested roll.
- Determine the applicable mechanics.
- Generate random results.
- Calculate the final result.
- Save the result.
- Broadcast only to authorised recipients.

The browser must never be able to submit an arbitrary final result.

## 9.6 Secrets and configuration

Use environment variables.

Never commit:

- Database passwords.
- Session secrets.
- API keys.
- Private tokens.
- Production credentials.

Include a `.env.example` file containing variable names and safe placeholder values.

Never include actual secrets in `.env.example`.

---

# 10. DEVELOPMENT PHASES

The project must be developed in the following phases.

Each phase is a separate implementation milestone.

**Complete, test, and review each phase before moving to the next.**

Do not implement later-phase features prematurely unless a small preparatory change is necessary for the current phase.

Each phase must produce a working and testable result.

---

# PHASE 0 â€” PROJECT PREPARATION AND PLANNING

## Objective

Prepare the repository and establish the architecture before implementation begins.

## Tasks

1. Inspect the existing repository.
2. Identify whether any code or configuration already exists.
3. Do not overwrite existing work without understanding it.
4. Create a project implementation plan.
5. Create the initial repository structure.
6. Document the selected technology stack.
7. Create a list of environment variables.
8. Establish coding conventions.
9. Create a development README.
10. Create a project task checklist.

## Suggested initial repository structure

```text
immortal-cultivation/
â”‚
â”œâ”€â”€ COPILOT_INSTRUCTIONS.md
â”œâ”€â”€ README.md
â”œâ”€â”€ .gitignore
â”œâ”€â”€ .env.example
â”‚
â”œâ”€â”€ client/
â”‚   â”œâ”€â”€ src/
â”‚   â”‚   â”œâ”€â”€ app/
â”‚   â”‚   â”œâ”€â”€ components/
â”‚   â”‚   â”œâ”€â”€ pages/
â”‚   â”‚   â”œâ”€â”€ features/
â”‚   â”‚   â”œâ”€â”€ hooks/
â”‚   â”‚   â”œâ”€â”€ services/
â”‚   â”‚   â”œâ”€â”€ styles/
â”‚   â”‚   â””â”€â”€ main.tsx
â”‚   â””â”€â”€ package.json
â”‚
â”œâ”€â”€ server/
â”‚   â”œâ”€â”€ src/
â”‚   â”‚   â”œâ”€â”€ config/
â”‚   â”‚   â”œâ”€â”€ middleware/
â”‚   â”‚   â”œâ”€â”€ routes/
â”‚   â”‚   â”œâ”€â”€ controllers/
â”‚   â”‚   â”œâ”€â”€ services/
â”‚   â”‚   â”œâ”€â”€ repositories/
â”‚   â”‚   â”œâ”€â”€ sockets/
â”‚   â”‚   â”œâ”€â”€ validation/
â”‚   â”‚   â””â”€â”€ index.ts
â”‚   â”œâ”€â”€ prisma/
â”‚   â”‚   â””â”€â”€ schema.prisma
â”‚   â””â”€â”€ package.json
â”‚
â”œâ”€â”€ shared/
â”‚   â”œâ”€â”€ types/
â”‚   â”œâ”€â”€ schemas/
â”‚   â””â”€â”€ rules/
â”‚
â”œâ”€â”€ docs/
â”‚   â”œâ”€â”€ architecture/
â”‚   â”œâ”€â”€ database/
â”‚   â”œâ”€â”€ api/
â”‚   â”œâ”€â”€ game-rules/
â”‚   â””â”€â”€ development/
â”‚
â””â”€â”€ tests/
    â”œâ”€â”€ integration/
    â””â”€â”€ e2e/
```

Adjust this structure if there is a clear technical reason.

## Completion criteria

- [ ] Repository structure exists.
- [ ] Technology choices are documented.
- [ ] Environment variable requirements are documented.
- [ ] Development instructions exist.
- [ ] No production credentials are committed.
- [ ] The project can be installed locally.

---

# PHASE 1 â€” APPLICATION FOUNDATION AND VISUAL FRAMEWORK

## Objective

Create the initial working application with its basic visual identity.

Do not implement character creation, campaigns, or complex application logic yet.

## Tasks

1. Set up the React and Vite frontend.
2. Set up the Express backend.
3. Configure TypeScript.
4. Configure shared types where appropriate.
5. Configure basic frontend/backend communication.
6. Add a basic health-check endpoint.
7. Create the global design system.
8. Implement the responsive application shell.
9. Implement the main navigation.
10. Implement placeholder pages.
11. Configure local development scripts.
12. Add basic error handling.
13. Add initial automated tests.

## Required frontend pages

Create placeholder versions of:

- Dashboard
- My Characters
- My Campaigns
- Create Campaign
- Join Campaign
- Account Settings

Create placeholder campaign sections:

- Overview
- Characters
- Chat & Rolls
- Members
- Settings

The pages should be navigable, even if their functionality is not yet implemented.

## Visual acceptance criteria

- [ ] Dark cultivation-inspired theme is established.
- [ ] Gold and jade accents are implemented consistently.
- [ ] Typography is readable.
- [ ] Main navigation works.
- [ ] Placeholder pages load.
- [ ] Layout adapts to mobile.
- [ ] Frontend can communicate with the backend.
- [ ] Backend health check works.
- [ ] No major browser console errors.

---

# PHASE 2 â€” DATABASE AND AUTHENTICATION

## Objective

Implement the database foundation and secure user accounts.

This phase establishes the ownership and identity systems required by everything else.

## Tasks

1. Configure PostgreSQL.
2. Configure Prisma.
3. Create the initial User model.
4. Create database migrations.
5. Implement user registration.
6. Implement login.
7. Implement logout.
8. Implement authenticated session handling.
9. Implement authentication middleware.
10. Implement a current-user endpoint.
11. Implement account settings basics.
12. Add authentication tests.

## Required API endpoints

Suggested initial endpoints:

```text
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
PATCH /api/users/me
```

These are proposed endpoint names. Keep endpoint naming consistent throughout the application.

## Security acceptance criteria

- [ ] Passwords are securely hashed.
- [ ] Duplicate accounts are prevented.
- [ ] Login works.
- [ ] Logout works.
- [ ] Unauthenticated users cannot access protected endpoints.
- [ ] Users cannot access another user's private account data.
- [ ] Sessions are handled securely.
- [ ] Input validation is implemented.
- [ ] Authentication tests pass.

---

# PHASE 3 â€” PERSONAL CHARACTER LIBRARY

## Objective

Allow users to create and manage characters in their personal libraries.

At this stage, character creation may use a basic editable data structure.

Do not implement unverified game mechanics.

## Tasks

1. Create the PersonalCharacter database model.
2. Create character CRUD endpoints.
3. Create the personal character library page.
4. Create a character creation page.
5. Create a basic character editor.
6. Create a character summary view.
7. Implement character duplication.
8. Implement character deletion.
9. Implement character sorting and searching.
10. Implement ownership validation.
11. Add automated tests.

CRUD means Create, Read, Update, and Delete.

## Suggested API endpoints

```text
GET    /api/characters
POST   /api/characters
GET    /api/characters/:id
PATCH  /api/characters/:id
DELETE /api/characters/:id
POST   /api/characters/:id/duplicate
```

## Important rules

- A user can only edit their own personal characters.
- A user cannot view another user's private character library.
- Character duplication creates a new independent record.
- Deleting a character must not affect unrelated records.

## Completion criteria

- [ ] Users can create characters.
- [ ] Users can view their characters.
- [ ] Users can edit their characters.
- [ ] Users can duplicate characters.
- [ ] Users can delete characters.
- [ ] Character ownership is enforced.
- [ ] Changes persist after restarting the application.
- [ ] Tests cover ownership and CRUD behaviour.

---

# PHASE 4 â€” CHARACTER CREATION WIZARD AND GAME RULES FOUNDATION

## Objective

Build the guided character creation system and prepare the rules engine.

This is one of the most important phases.

Do not begin detailed implementation until the relevant character creation rules have been reviewed and documented.

## Preparation tasks

Before implementation:

1. Review the Core Rulebook.
2. Review the Cultivator's Codex.
3. Identify the complete character creation process.
4. Document all required fields.
5. Document all point budgets and costs.
6. Document prerequisites.
7. Document automatic benefits.
8. Document derived values.
9. Identify conflicting or unclear rules.
10. Obtain clarification where required.
11. Create the Game Rules Data Specification.
12. Have the project owner approve the specification.

## Implementation tasks

1. Create the rules data structure.
2. Create the character creation wizard.
3. Implement step navigation.
4. Implement saving and resuming.
5. Implement character point tracking.
6. Implement prerequisite validation.
7. Implement automatic benefits.
8. Implement derived value calculations where verified.
9. Implement final character validation.
10. Connect the wizard to the personal character library.
11. Add unit and integration tests.

## Character creation flow

```mermaid
flowchart TD
    A[Start Character Creation]
    B[Identity]
    C[Background]
    D[Physique]
    E[Attributes]
    F[Talents]
    G[Cultivation]
    H[Techniques and Manuals]
    I[Equipment]
    J[Review]
    K{Valid Character?}
    L[Save Character]
    M[Return to Wizard]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    H --> I
    I --> J
    J --> K
    K -->|Yes| L
    K -->|No| M
    M --> B
```

This sequence is provisional and must be reconciled with the official rules.

## Completion criteria

- [ ] Wizard is navigable.
- [ ] Users can save incomplete characters.
- [ ] Users can resume character creation.
- [ ] Character options come from the rules layer.
- [ ] Point budgets are tracked correctly.
- [ ] Prerequisites are validated.
- [ ] Automatic benefits are applied correctly.
- [ ] Derived values use approved formulas.
- [ ] Backend validates final character data.
- [ ] Tests cover the verified rules.

---

# PHASE 5 â€” CAMPAIGN MANAGEMENT AND MEMBERSHIP

## Objective

Allow users to create campaigns, invite players, and manage campaign membership.

## Tasks

1. Create the Campaign model.
2. Create CampaignMember.
3. Implement campaign creation.
4. Implement campaign listing.
5. Implement campaign details.
6. Implement campaign editing.
7. Implement campaign deletion or archival.
8. Implement campaign membership.
9. Implement invitation creation.
10. Implement invitation validation.
11. Implement invitation revocation.
12. Implement GM and player roles.
13. Implement member management.
14. Implement campaign settings.
15. Add automated tests.

## Suggested API endpoints

```text
GET    /api/campaigns
POST   /api/campaigns
GET    /api/campaigns/:id
PATCH  /api/campaigns/:id
DELETE /api/campaigns/:id

GET    /api/campaigns/:id/members
DELETE /api/campaigns/:id/members/:userId

POST   /api/campaigns/:id/invitations
GET    /api/invitations/:code
POST   /api/invitations/:code/join
DELETE /api/invitations/:id
```

## Campaign permissions

- The campaign creator initially becomes the GM.
- A campaign member has a role within that campaign.
- A user can belong to multiple campaigns.
- Only authorised users can manage campaign membership.
- Only campaign members can access campaign content.
- Campaign permissions must be checked server-side.

## Completion criteria

- [ ] Users can create campaigns.
- [ ] Campaign creators become GMs.
- [ ] Users can view their campaigns.
- [ ] GMs can invite players.
- [ ] Players can join through invitations.
- [ ] GMs can revoke invitations.
- [ ] GMs can manage members.
- [ ] Campaign roles are enforced.
- [ ] Campaign access is isolated.
- [ ] Tests cover membership and permissions.

---

# PHASE 6 â€” CAMPAIGN CHARACTER COPIES

## Objective

Allow players to assign personal characters to campaigns while preserving independent campaign copies.

## Tasks

1. Create the CampaignCharacter model.
2. Implement character assignment.
3. Copy character data into the campaign record.
4. Allow players to create campaign characters.
5. Implement campaign character listing.
6. Implement campaign character editing.
7. Implement GM editing permissions.
8. Implement character removal.
9. Implement campaign character summaries.
10. Implement character history basics.
11. Add automated tests.

## Copying behaviour

When a personal character is assigned to a campaign:

1. Verify that the user owns the personal character.
2. Verify that the user belongs to the campaign.
3. Create a new CampaignCharacter record.
4. Copy the relevant character data.
5. Retain the source personal character ID for reference.
6. Keep the campaign copy independent from the original.

Use a database transaction where appropriate.

## Permission requirements

- Players can edit their own campaign characters.
- GMs can edit every campaign character.
- Players cannot edit another player's character.
- Campaign characters are only accessible to campaign members.
- Campaign copies remain independent.

## Completion criteria

- [ ] Personal characters can be assigned to campaigns.
- [ ] Campaign copies are independent.
- [ ] Players can create new campaign characters.
- [ ] Players can edit their own campaign characters.
- [ ] GMs can edit all campaign characters.
- [ ] Other players cannot edit a player's character.
- [ ] Deleting a campaign copy preserves the personal original.
- [ ] Changes do not leak between campaigns.
- [ ] Tests verify copy independence and permissions.

---

# PHASE 7 â€” CAMPAIGN CHAT AND REAL-TIME ACTIVITY

## Objective

Implement the shared campaign chat and activity feed.

## Tasks

1. Configure Socket.IO.
2. Implement authenticated socket connections.
3. Implement campaign room membership.
4. Verify campaign membership before joining rooms.
5. Implement chat message persistence.
6. Implement message retrieval.
7. Implement real-time message broadcasting.
8. Implement message timestamps.
9. Implement sender identification.
10. Implement activity feed pagination.
11. Implement reconnection behaviour.
12. Add automated tests.

## Activity architecture

```mermaid
flowchart TD
    A[User Sends Chat Message]
    B[Socket Authentication]
    C[Campaign Membership Check]
    D[Validate Message]
    E[Save Message to PostgreSQL]
    F[Broadcast to Campaign Room]
    G[Other Members Receive Message]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
```

## Important rules

- Persist messages before broadcasting.
- Do not trust client-supplied user identities.
- Do not allow non-members into campaign rooms.
- Apply message length limits.
- Validate message content.
- Prevent users from impersonating other users.
- Support reconnecting and retrieving missed messages.

## Completion criteria

- [ ] Campaign chat works.
- [ ] Messages persist in PostgreSQL.
- [ ] Messages appear in real time.
- [ ] Sender identity is correct.
- [ ] Non-members cannot access campaign chat.
- [ ] Reconnection restores recent activity.
- [ ] Chat works on mobile.
- [ ] Tests cover message permissions.

---

# PHASE 8 â€” DICE ROLL SYSTEM

## Objective

Implement the campaign dice system using the official Immortal Cultivation Core Roll rules.

This phase should not be considered complete until the actual roll mechanics have been documented and approved.

## Preparation

Create a Dice and Core Roll specification that identifies:

- Roll types.
- Dice expressions.
- Base dice.
- Attributes or values involved.
- Modifiers.
- Bonuses.
- Penalties.
- Success conditions.
- Critical results, if applicable.
- Any special roll behaviour.

Do not invent missing mechanics.

## Implementation tasks

1. Create the server-side dice service.
2. Implement the verified roll formula.
3. Implement input validation.
4. Implement secure random number generation.
5. Implement modifiers.
6. Implement roll result calculation.
7. Implement roll persistence.
8. Implement the roll interface.
9. Implement character selection.
10. Implement public rolls.
11. Implement private rolls.
12. Implement roll feed filtering.
13. Add automated tests.

## Roll request flow

```mermaid
flowchart TD
    A[Player Requests Roll]
    B[Authenticate User]
    C[Check Campaign Membership]
    D[Validate Roll Request]
    E[Load Required Character Data]
    F[Apply Official Roll Rules]
    G[Generate Dice on Server]
    H[Calculate Result]
    I[Save Roll]
    J{Visibility}
    K[Broadcast to Campaign]
    L[Send Only to Authorised Users]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    H --> I
    I --> J
    J -->|Public| K
    J -->|Private| L
```

## Roll visibility requirements

Public rolls:

- Visible to all campaign members.

Private rolls:

- Visible to the player who made the roll.
- Visible to the GM.
- Not visible to other players.

Private rolls must not be included in public campaign broadcasts.

## Completion criteria

- [ ] Official Core Roll rules are documented.
- [ ] Server-side dice generation works.
- [ ] Modifiers are applied correctly.
- [ ] Results are persisted.
- [ ] Public rolls are visible to all campaign members.
- [ ] Private rolls are restricted correctly.
- [ ] Users cannot forge results.
- [ ] Users cannot roll as another user.
- [ ] Roll history is available.
- [ ] Automated tests verify calculations and visibility.

---

# PHASE 9 â€” COMBINED CAMPAIGN CHAT AND ROLL EXPERIENCE

## Objective

Bring chat and dice rolls together into a polished campaign activity interface.

## Tasks

1. Combine chat and roll activity.
2. Implement All Activity filtering.
3. Implement Chat filtering.
4. Implement Rolls filtering.
5. Distinguish chat messages from roll results.
6. Display character names where appropriate.
7. Display visibility indicators where appropriate.
8. Implement activity pagination.
9. Improve real-time updates.
10. Implement reconnect recovery.
11. Improve mobile usability.

## Suggested interface

The campaign activity page should contain:

- Campaign title and navigation.
- Main activity feed.
- Chat input.
- Roll controls.
- Character selection.
- Visibility selector.
- Activity filters.

The activity feed should be the central focus.

Avoid forcing users to navigate to separate pages every time they want to chat or make a roll.

## Completion criteria

- [ ] Chat and rolls share one activity interface.
- [ ] Filters work.
- [ ] Public and private visibility remains secure.
- [ ] Activity appears in real time.
- [ ] Historical activity loads correctly.
- [ ] Mobile layout is usable.

---

# PHASE 10 â€” GAME RULES UTILITIES AND CHARACTER PROGRESSION

## Objective

Expand the character system beyond initial creation.

This phase adds rules-driven character management and progression.

Only implement mechanics that have been verified against the game documents.

## Potential features

- Attribute progression.
- Cultivation progression.
- Experience tracking.
- Resource tracking.
- Technique management.
- Martial art management.
- Spell management.
- Manual management.
- Equipment management.
- Character history.
- Derived statistics.
- Character advancement records.

## Body cultivation

Implement body cultivation as a separate rules module.

The Body Cultivator Manual governs body cultivation where it conflicts with the Core Rulebook.

Ensure the implementation distinguishes between Spirit Energy and Vital Energy where the rules require it.

Do not assume that every character follows the same cultivation path.

## Implementation principles

- Keep progression calculations in the rules layer.
- Validate changes on the backend.
- Record important character changes in CharacterHistory.
- Preserve the ability to inspect previous values.
- Avoid silently changing existing character values after rules updates.

## Completion criteria

- [ ] Verified progression mechanics are implemented.
- [ ] Backend validates progression.
- [ ] Character history records relevant changes.
- [ ] Character sheets display updated values.
- [ ] Rules calculations have automated tests.
- [ ] No unverified formulas have been introduced.

---

# PHASE 11 â€” GM TOOLS AND QUALITY-OF-LIFE FEATURES

## Objective

Improve the GM experience and make campaign management more convenient.

This phase should only begin once the main application is stable.

## Potential features

- GM announcements.
- Campaign notes.
- Private GM notes.
- Character management shortcuts.
- Activity moderation.
- Campaign activity search.
- Campaign archival.
- Character export.
- Character import.
- Campaign summaries.
- Additional campaign settings.

These are optional features and should be prioritised according to actual usefulness.

## Completion criteria

- [ ] GM-only features are properly restricted.
- [ ] Private GM information is not exposed to players.
- [ ] Campaign tools are usable.
- [ ] Important actions are recorded where appropriate.
- [ ] Tests cover GM permissions.

---

# PHASE 12 â€” TESTING, SECURITY REVIEW, AND VERSION 1 RELEASE

## Objective

Prepare a stable Version 1 release.

Do not add major new features during this phase unless they are required to fix a release-blocking problem.

## 12.1 Functional testing

Test the complete user journey.

### Account journey

- Register.
- Log in.
- Log out.
- Update account information.

### Character journey

- Create a personal character.
- Edit a character.
- Duplicate a character.
- Delete a character.
- Assign a character to a campaign.
- Edit a campaign copy.
- Verify the personal original is unchanged.

### Campaign journey

- Create a campaign.
- Generate an invitation.
- Join using the invitation.
- View campaign members.
- Manage campaign characters.
- Change campaign settings.

### Chat journey

- Send a message.
- Receive a message.
- Disconnect.
- Reconnect.
- Recover recent activity.

### Dice journey

- Make a public roll.
- Make a private roll.
- Verify the GM can see the private roll.
- Verify other players cannot see it.
- Verify the server calculates the result.
- Verify the roll persists.

## 12.2 Security testing

Test:

- Unauthenticated access.
- Cross-user character access.
- Cross-campaign data access.
- Player attempting to edit another player's character.
- Player attempting to edit campaign settings.
- Invalid invitation codes.
- Revoked invitations.
- Expired invitations.
- Private roll leakage.
- Forged dice results.
- Forged user identities.
- Malformed API requests.

## 12.3 Database testing

Verify:

- Data persists after application restart.
- Relationships are correct.
- Foreign keys are enforced.
- Duplicate memberships are prevented.
- Deleting a campaign does not cause unintended data loss.
- Character copies remain independent.
- Migrations work on a fresh database.

## 12.4 Performance and reliability

Check:

- Application loading speed.
- Campaign activity loading.
- Database query efficiency.
- Socket.IO reconnection.
- Multiple users using the same campaign.
- Mobile usability.
- Error handling.
- Server restart behaviour.

## 12.5 Deployment

Prepare:

- Production environment variables.
- Production database.
- Render web service.
- Database migrations.
- Production build.
- Health-check endpoint.
- Error logging.
- Backup strategy.

Verify the current Render configuration and service limitations before deployment.

Do not claim that deployment is successful until the live application has been tested.

## Version 1 release criteria

Version 1 is complete when:

- [ ] Users can register and log in.
- [ ] Users can manage personal characters.
- [ ] Users can create campaigns.
- [ ] Users can invite and manage players.
- [ ] Players can join campaigns.
- [ ] Personal characters can be copied into campaigns.
- [ ] Campaign character copies remain independent.
- [ ] Players can edit their own campaign characters.
- [ ] GMs can edit campaign characters.
- [ ] The character creation wizard works with verified rules.
- [ ] Campaign chat works.
- [ ] Public rolls work.
- [ ] Private rolls work securely.
- [ ] Activity is persisted.
- [ ] The application is responsive.
- [ ] Core functionality has automated tests.
- [ ] Security checks have passed.
- [ ] The application is deployed and verified on Render.

---

# 11. API DESIGN GUIDELINES

Use REST endpoints for standard operations.

Use Socket.IO for real-time events.

Keep endpoint naming consistent.

## 11.1 API conventions

- Use JSON request and response bodies.
- Use appropriate HTTP status codes.
- Validate all incoming requests.
- Return consistent error structures.
- Never expose sensitive database fields.
- Use pagination for large lists.
- Enforce authentication and permissions.
- Avoid exposing internal stack traces in production.

## 11.2 Suggested error format

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have permission to perform this action."
  }
}
```

Use stable error codes so that the frontend can respond consistently.

## 11.3 API documentation

Maintain an API specification in:

```text
docs/api/API_SPECIFICATION.md
```

Update it whenever endpoints or their permissions change.

---

# 12. SOCKET.IO EVENT GUIDELINES

Use clear, consistent event names.

Suggested events:

## Client to server

```text
campaign:join        # canonical; `join-campaign` alias
campaign:leave
chat:send
roll:submit          # canonical; `roll:request` alias. core-roll | combat-clash
activity:request
```

## Server to client

```text
campaign:joined      # canonical; `chat:joined` alias
campaign:error       # canonical; `chat:error` alias
campaign:left
chat:new
roll:new
activity:new
activity:history
combat:new           # combat-clash (Phase 0 C23)
roll:error
chat:error
```

Names are aligned with the implementation (Phase 0 C23); listed aliases retained for compatibility. `activity:request` retrieves missed/persisted activity on reconnect. `roll:submit`/`roll:request` share validation with REST `POST /campaigns/:id/rolls`. REST roll/chat submissions also emit the same `*:new`/`activity:new`/`combat:new` when Socket.IO is attached. No persisted combat session yet (combat session = Phase 5); `combat:new` is a combat-clash event.

## Socket.IO rules

1. Authenticate connections.
2. Verify campaign membership.
3. Validate every event payload.
4. Do not trust client-supplied identities.
5. Persist activity before broadcasting.
6. Enforce visibility before sending data.
7. Handle disconnects gracefully.
8. Allow clients to retrieve missed activity.
9. Prevent unauthorised room access.
10. Avoid broadcasting sensitive data to general rooms.

---

# 13. FRONTEND DEVELOPMENT GUIDELINES

## 13.1 Component structure

Build reusable components.

Examples:

```text
components/
  layout/
    AppLayout
    MainNavigation
    CampaignNavigation

  ui/
    Button
    Modal
    Input
    Select
    Card
    Badge
    LoadingState
    ErrorMessage

  character/
    CharacterCard
    CharacterSheet
    CharacterSummary
    CharacterEditor

  campaign/
    CampaignCard
    CampaignMembers
    CampaignSettings

  activity/
    ActivityFeed
    ChatMessage
    RollResult
    ChatInput
    RollControls
```

## 13.2 State management

Keep state management simple.

Use React state and context where appropriate.

Introduce a dedicated state management library only if the application's complexity justifies it.

Do not duplicate server state unnecessarily.

## 13.3 Loading and error states

Every major page should account for:

- Loading.
- Empty state.
- Error state.
- Successful state.
- Permission denied.
- Not found.

Do not leave users with blank screens when a request fails.

## 13.4 Forms

Forms should:

- Validate input.
- Show useful error messages.
- Prevent accidental duplicate submissions.
- Indicate when data is saving.
- Preserve user input when possible.

---

# 14. BACKEND DEVELOPMENT GUIDELINES

## 14.1 Separation of responsibilities

Keep the backend organised into clear layers.

Suggested responsibilities:

- Routes: define endpoints.
- Controllers: handle HTTP requests and responses.
- Services: implement business logic.
- Repositories: perform database operations where useful.
- Middleware: authentication, authorisation, and validation.
- Schemas: validate input.
- Rules: calculate game mechanics.
- Socket handlers: handle real-time communication.

Avoid putting all business logic into route handlers.

## 14.2 Transactions

Use database transactions when multiple related operations must succeed or fail together.

Examples:

- Joining a campaign.
- Creating a campaign and its initial membership.
- Copying a character into a campaign.
- Saving a roll and its associated activity record.

## 14.3 Error handling

Implement centralised error handling.

Log useful technical information on the server.

Return safe and understandable errors to users.

Do not expose sensitive implementation details.

---

# 15. TESTING GUIDELINES

Testing is part of implementation, not an optional final task.

Every major feature should include tests.

## 15.1 Unit tests

Use unit tests for:

- Game calculations.
- Character validation.
- Permission logic.
- Invitation validation.
- Dice calculations.
- Data transformation.
- Utility functions.

## 15.2 Integration tests

Test complete backend operations:

- Registering.
- Logging in.
- Creating characters.
- Creating campaigns.
- Joining campaigns.
- Copying characters.
- Editing campaign characters.
- Sending messages.
- Making rolls.
- Retrieving private and public activity.

## 15.3 End-to-end tests

Prioritise complete user journeys.

A minimum end-to-end test should cover:

1. Register User A.
2. Register User B.
3. User A creates a campaign.
4. User A invites User B.
5. User B joins.
6. User B adds a character.
7. User B edits their character.
8. User A views and edits the character as GM.
9. Both users exchange chat messages.
10. User B makes a public roll.
11. User B makes a private roll.
12. Confirm User A can see the private roll as GM.
13. Confirm another player cannot see that private roll.

---

# 16. DOCUMENTATION REQUIREMENTS

Maintain the following documents as the project develops.

```text
docs/
  architecture/
    ARCHITECTURE.md

  database/
    DATABASE_SPECIFICATION.md

  api/
    API_SPECIFICATION.md

  game-rules/
    GAME_RULES_DATA_SPECIFICATION.md
    DICE_AND_ROLL_SPECIFICATION.md
    CHARACTER_CREATION_SPECIFICATION.md

  development/
    DEVELOPMENT_LOG.md
    TESTING_GUIDE.md
    DEPLOYMENT_GUIDE.md
```

Not all documents need to be completed immediately.

Create them when the corresponding phase begins.

Keep documentation consistent with the actual implementation.

Do not document functionality as complete when it is only planned.

---

# 17. GIT AND VERSION CONTROL

Use Git throughout development.

## 17.1 Commit strategy

Make commits at meaningful milestones.

Examples:

```text
chore: initialise project structure
feat: add application layout and theme
feat: implement user authentication
feat: add personal character library
feat: implement campaign creation
feat: add campaign invitations
feat: implement campaign character copies
feat: add campaign chat
feat: implement dice roll service
test: add campaign permission tests
fix: prevent private roll leakage
```

## 17.2 Branching

For a solo project, a simple branching strategy is sufficient.

Use:

- `main` for stable working versions.
- Feature branches for larger pieces of work, if useful.

Do not make untested, large changes directly to the stable branch.

## 17.3 Database migrations

Every database schema change must have a migration.

Do not rely on manually editing production database tables.

Do not reset or delete production data to resolve migration problems.

---

# 18. HOW YOU MUST WORK AS A COPILOT AGENT

This section is particularly important.

Follow these instructions whenever the project owner asks you to implement a feature.

## 18.1 Work incrementally

Do not attempt to complete an entire phase in a single enormous change.

Break each phase into small, independently testable tasks.

For example, when implementing authentication:

1. Create the database model.
2. Run the migration.
3. Implement registration.
4. Test registration.
5. Implement login.
6. Test login.
7. Implement logout.
8. Test logout.
9. Implement protected routes.
10. Test access restrictions.

Do not move on if a task has broken existing functionality.

## 18.2 Before changing code

Before implementing a requested task:

1. Inspect the relevant files.
2. Understand the existing architecture.
3. Identify dependencies.
4. Identify affected database models.
5. Identify affected API endpoints.
6. Identify affected frontend components.
7. Identify security implications.
8. Identify required tests.

Do not make assumptions about existing code.

## 18.3 Before making major architectural changes

Explain:

- What needs to change.
- Why it needs to change.
- What files or modules will be affected.
- Whether database migrations are required.
- Whether existing functionality could be affected.

Request approval before making major architectural changes.

## 18.4 After implementing a task

Always:

1. Run the relevant tests.
2. Run TypeScript checks.
3. Run linting where configured.
4. Check for build errors.
5. Review the changed files.
6. Check that existing functionality still works.
7. Update relevant documentation.
8. Report what was completed.
9. Report anything incomplete.
10. Identify the next logical task.

Never claim that tests passed unless you actually ran them.

## 18.5 Do not overengineer

Avoid:

- Unnecessary microservices.
- Unnecessary containers.
- Complicated state management.
- Excessive abstraction.
- Premature optimisation.
- Multiple databases.
- Unnecessary third-party dependencies.
- Large frameworks for small features.

Prefer simple, well-organised, maintainable code.

## 18.6 Do not create fake functionality

Do not implement buttons that do nothing.

Do not create mock data that looks like real user data without clearly identifying it as demonstration data.

Do not mark a feature complete merely because its interface exists.

A feature is complete only when its relevant functionality, validation, permissions, persistence, and tests are working.

## 18.7 Preserve existing work

Before modifying or replacing existing files:

- Inspect their contents.
- Understand their purpose.
- Preserve working functionality.
- Avoid unnecessary rewrites.
- Explain destructive changes.

Never delete user data or reset the database without explicit approval.

## 18.8 Ask for clarification when necessary

If a requirement is unclear, ask a specific question.

In particular, ask before implementing:

- Unspecified game formulas.
- Unspecified character creation costs.
- Unspecified prerequisites.
- Conflicting rules.
- Unclear permissions.
- Destructive database operations.
- Major architecture changes.

Do not silently guess.

---

# 19. DEFINITION OF DONE

A task is not complete simply because code has been written.

A task is complete when:

1. The requested functionality exists.
2. The code is integrated into the application.
3. Input validation is implemented.
4. Permissions are enforced where applicable.
5. Data persists correctly where required.
6. Relevant tests have been written and pass.
7. Existing functionality still works.
8. Errors are handled appropriately.
9. The interface is usable.
10. Relevant documentation is updated.

For game mechanics, the additional requirement is that the implementation must match an approved rules specification.

---

# 20. VERSION 1 SCOPE CONTROL

The initial Version 1 should concentrate on the following systems:

| Feature | Version 1 priority |
|---|---|
| Registration and login | Essential |
| User dashboard | Essential |
| Personal character library | Essential |
| Character creation wizard | Essential |
| Character sheets | Essential |
| Campaign creation | Essential |
| Campaign invitations | Essential |
| Campaign membership | Essential |
| Campaign character copies | Essential |
| Player and GM permissions | Essential |
| Campaign chat | Essential |
| Public dice rolls | Essential |
| Private dice rolls | Essential |
| Persistent activity history | Essential |
| Render deployment | Essential |
| Basic character progression | Only verified core functionality |
| Advanced combat tools | Later |
| Maps and tokens | Later |
| NPC management | Later |
| Crafting interface | Later |
| Advanced inventory | Later |
| Technique catalogue browsing | Later |
| File attachments | Later |
| Advanced campaign analytics | Later |

Do not allow optional future features to delay the completion of the essential Version 1 systems.

---

# 21. FINAL INSTRUCTION

Build Immortal Cultivation as a stable, practical, and expandable tabletop roleplaying platform.

The primary goal is not to create the largest possible application.

The goal is to create a website that players and GMs can reliably use to:

- Create and manage characters.
- Create and manage campaigns.
- Play together.
- Communicate.
- Make and review dice rolls.
- Track character development.

Follow the development phases in order.

Prioritise data integrity, security, maintainability, and correct game mechanics.

Never invent game rules.

Never skip testing.

Never implement the entire project in one uncontrolled operation.

**Work in small increments, verify each increment, and build towards a complete and reliable Version 1.**