# IMMORTAL CULTIVATION
# Database Specification

**Document:** Database Specification  
**Version:** 1.0  
**Database:** PostgreSQL  
**ORM:** Prisma

---

# 1. PURPOSE

This document defines the initial database structure for the Immortal Cultivation web application.

The database must support:

- User accounts.
- Personal character libraries.
- Campaigns.
- Campaign membership.
- Campaign-specific character copies.
- Invitations.
- Chat messages.
- Dice rolls.
- Character history.
- Campaign settings.

The database must preserve data integrity and enforce appropriate relationships.

# 2. GENERAL DATABASE RULES

1. Use PostgreSQL.
2. Use Prisma ORM.
3. Use UUID primary keys.
4. Use foreign keys.
5. Use database migrations.
6. Use appropriate indexes.
7. Use transactions for related operations.
8. Avoid unnecessary duplication.
9. Validate JSON data before saving.

## Foreign keys and `onDelete` (Phase 0 C25)

Every reference must be a real FK; no dangling IDs. `onDelete` policy is explicit per relation (not defaulted blindly):

| Relation | `onDelete` | Rationale |
|---|---|---|
| `Campaign.ownerId` → `User.id` | **Restrict** | Owner must remain a GM and cannot be removed (app); prevent deleting an owning user. `CampaignMember.user` cascade still removes memberships elsewhere. |
| `CampaignMember.campaignId` → `Campaign.id` / `.userId` → `User.id` | Cascade | membership ends with campaign or user |
| `CampaignInvitation.campaignId` → `Campaign.id` | Cascade | invites die with campaign |
| `CampaignInvitation.createdById` → `User.id` | Cascade | invitations are not critical user data |
| `PersonalCharacter.ownerId` → `User.id` | Cascade | personal library belongs to user |
| `CampaignCharacter.campaignId` → `Campaign.id` / `.ownerId` → `User.id` | Cascade | campaign copy belongs to campaign |
| `CampaignCharacter.sourcePersonalCharacterId` → `PersonalCharacter.id` | **SetNull** | **campaign copies are independent; never delete a copy; clear source ref if personal removed** |
| `CharacterHistory.campaignCharacterId`/`.personalCharacterId` → …`id` (nullable) | Cascade | history follows its subject |
| `CharacterHistory.userId` → `User.id` | Cascade | — |
| `Activity.campaignId` → `Campaign.id` / `.userId` → `User.id` | Cascade | activity belongs to campaign |
| `Activity.characterId` → `CampaignCharacter.id` (nullable) | **SetNull** | **don't delete activity; clear reference if character removed** |
| `Session.userId` → `User.id` | Cascade | — |

**Soft deletion** (`deletedAt`) is used for `PersonalCharacter` and `CampaignCharacter`; `Campaign` uses `archivedAt`. App never hard-deletes those; `CampaignMember.removeMember` hard-removes membership only. FK `SetNull`/`Cascade` covers hard cascades (e.g. campaign removal). **Character copies remain independent**; `sourcePersonalCharacterId` is a nullable reference, not ownership. **Campaign deletion** removes its own members/invitations/characters/activity via FK cascade; **does not touch personal characters or other campaigns**.
10. Never rely on frontend validation alone.

# 3. USER MODEL

The User model represents a registered account.

Suggested fields:

| Field | Type | Purpose |
|---|---|---|
| id | UUID | Primary key |
| email | String | Unique email |
| username | String | Display name |
| passwordHash | String | Secure password hash |
| createdAt | DateTime | Account creation |
| updatedAt | DateTime | Last update |

Requirements:

- Email must be unique.
- Password hashes must never be returned by API endpoints.
- Usernames should have appropriate validation.
- Account deletion must not accidentally destroy unrelated campaign data.

# 4. CAMPAIGN MODEL

Represents a campaign.

| Field | Type | Purpose |
|---|---|---|
| id | UUID | Primary key |
| name | String | Campaign name |
| description | String | Campaign description |
| ownerId | UUID | Original campaign creator |
| archivedAt | DateTime? | Optional archival |
| createdAt | DateTime | Creation date |
| updatedAt | DateTime | Last update |

The owner is initially the GM.

The campaign owner and current GM permissions should be handled consistently if GM ownership can be transferred.

# 5. CAMPAIGN MEMBER MODEL

Connects users to campaigns.

| Field | Type | Purpose |
|---|---|---|
| id | UUID | Primary key |
| campaignId | UUID | Campaign reference |
| userId | UUID | User reference |
| role | Enum | GM or PLAYER |
| joinedAt | DateTime | Membership date |

Constraints:

- campaignId and userId must be unique together.
- A user cannot have duplicate membership in the same campaign.
- Roles are assigned per campaign.

# 6. PERSONAL CHARACTER MODEL

Stores a character in the user's personal library.

| Field | Type | Purpose |
|---|---|---|
| id | UUID | Primary key |
| ownerId | UUID | Character owner |
| name | String | Character name |
| characterData | JSONB | Structured character information |
| rulesVersion | String? | Rules version used |
| createdAt | DateTime | Creation date |
| updatedAt | DateTime | Last update |
| deletedAt | DateTime? | Optional soft deletion |

The characterData field must follow a documented schema.

Do not store arbitrary unvalidated client data.

# 7. CAMPAIGN CHARACTER MODEL

Stores an independent character copy inside a campaign.

| Field | Type | Purpose |
|---|---|---|
| id | UUID | Primary key |
| campaignId | UUID | Campaign |
| ownerId | UUID | Player who controls the character |
| sourcePersonalCharacterId | UUID? | Original personal character |
| name | String | Character name |
| characterData | JSONB | Independent character data |
| rulesVersion | String? | Rules version |
| createdAt | DateTime | Creation date |
| updatedAt | DateTime | Last update |
| deletedAt | DateTime? | Optional soft deletion |

Important:

The characterData field must be copied when the campaign character is created.

It must not remain a live reference to the personal character.

Changes to one copy must not modify another copy.

# 8. INVITATION MODEL

Stores campaign invitations.

| Field | Type | Purpose |
|---|---|---|
| id | UUID | Primary key |
| campaignId | UUID | Campaign |
| codeHash | String | Hash of invitation code |
| createdById | UUID | Creator |
| expiresAt | DateTime? | Expiration |
| revokedAt | DateTime? | Revocation |
| maxUses | Integer? | Maximum uses |
| useCount | Integer | Uses so far |
| createdAt | DateTime | Creation date |

Store a secure hash of the invitation code rather than the plaintext code.

The original invitation secret should only be shown when it is generated.

# 9. ACTIVITY MODEL

Stores campaign activity.

Activity initially includes chat messages and dice rolls.

| Field | Type | Purpose |
|---|---|---|
| id | UUID | Primary key |
| campaignId | UUID | Campaign |
| userId | UUID | Creator |
| characterId | UUID? | Associated campaign character |
| type | Enum | CHAT or ROLL |
| visibility | Enum | PUBLIC or PRIVATE |
| content | JSONB | Structured activity data |
| createdAt | DateTime | Creation date |

The content structure must depend on the activity type.

Chat content and roll content should have separate validation schemas.

Do not allow users to access private activity records without permission.

# 10. CHARACTER HISTORY MODEL

Stores important character changes.

| Field | Type | Purpose |
|---|---|---|
| id | UUID | Primary key |
| campaignCharacterId | UUID | Campaign character |
| userId | UUID | User responsible |
| eventType | String | Type of change |
| description | String | Human-readable summary |
| previousData | JSONB? | Previous values |
| newData | JSONB? | New values |
| createdAt | DateTime | Event time |

Only meaningful changes should be recorded.

Do not create excessive history records for every minor UI interaction.

# 11. CAMPAIGN SETTINGS MODEL

Stores campaign configuration.

| Field | Type | Purpose |
|---|---|---|
| id | UUID | Primary key |
| campaignId | UUID | Campaign |
| allowPlayerPrivateRolls | Boolean | Whether players can make private rolls |
| settings | JSONB | Additional validated settings |

Use JSONB only for settings that genuinely benefit from flexible configuration.

Important security settings should be represented clearly and validated.

# 12. DATABASE RELATIONSHIPS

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

    CAMPAIGN_CHARACTER o|--o{ ACTIVITY : references
    CAMPAIGN_CHARACTER ||--o{ CHARACTER_HISTORY : tracks

    CAMPAIGN ||--o| CAMPAIGN_SETTINGS : configures
```

# 13. INDEXING

Add indexes for common queries.

At minimum, consider:

- User email.
- Campaign owner.
- Campaign membership by userId.
- Campaign membership by campaignId.
- Personal character ownerId.
- Campaign character campaignId.
- Campaign character ownerId.
- Activity campaignId and createdAt.
- Character history campaignCharacterId and createdAt.
- Invitation code hash.

Use composite indexes where they improve common queries.

## Added indexes (Phase 0 C25 + C8 keyset)

- `Campaign(ownerId)`, `CampaignInvitation(createdById)`, `CampaignInvitation(campaignId)`, `CampaignInvitation(expiresAt)`, `CampaignInvitation(codeHash @unique)`.
- `CampaignCharacter(sourcePersonalCharacterId)`, `CampaignCharacter(campaignId)`, `CampaignCharacter(ownerId)`, `CampaignCharacter(updatedAt)`, `CampaignMember(campaignId,userId @unique)`, `CampaignMember(userId)`.
- `Activity(characterId)`, `Activity(campaignId, createdAt DESC, id DESC)` (keyset pagination), `Activity(campaignId)`, `Activity(createdAt)`.
- `CharacterHistory(campaignCharacterId, createdAt)`, `CharacterHistory(personalCharacterId, createdAt)`, `CharacterHistory(createdAt)`, `CharacterHistory(userId)`.
- FKs themselves are indexed by Postgres where not already covered.

# 14. DATA OWNERSHIP AND DELETION

Character copies must remain independent.

Deleting a campaign character must not delete its personal original.

Deleting a personal character must not delete campaign copies.

Campaign deletion should use a deliberate deletion or archival policy.

Avoid cascading deletes that could unexpectedly destroy important user data.

Where appropriate, use soft deletion or archival.

# 15. DATABASE TRANSACTIONS

Use transactions for:

- Creating a campaign and its initial GM membership.
- Joining a campaign.
- Copying a personal character into a campaign.
- Creating a roll and its activity record.
- Recording important character changes.
- Any operation involving multiple related records.

# 16. CHARACTER DATA VALIDATION

The characterData JSONB structure must have a versioned schema.

Validation must occur before data is saved.

The backend must reject malformed character data.

Character data should not be treated as trusted merely because it is stored in JSONB.

# 17. MIGRATIONS

Every schema change must use a migration.

Do not manually modify production database tables.

Do not reset production data to solve migration issues.

Test migrations against a clean development database.

# 18. BACKUP AND RECOVERY

Document a backup strategy before public release.

Ensure that the database can be restored from backups.

Do not assume that the hosting provider's default database retention is sufficient.

# 19. VERSION 1 DATABASE REQUIREMENTS

Before Version 1:

- User records work.
- Campaign records work.
- Campaign membership works.
- Personal characters work.
- Campaign character copies work.
- Invitations work.
- Activity records work.
- Character history works where implemented.
- Campaign settings work.
- Relationships and permissions are tested.
- Migrations are documented.
- Data persists after service restarts.