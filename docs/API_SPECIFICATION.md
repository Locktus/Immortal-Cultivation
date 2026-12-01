# IMMORTAL CULTIVATION
# API Specification

**Document:** API Specification  
**Version:** 1.0  
**Protocol:** HTTPS REST API and Socket.IO  
**Format:** JSON

---

# 1. PURPOSE

This document defines the initial API design for the Immortal Cultivation application.

The API provides access to:

- Authentication.
- User accounts.
- Personal characters.
- Campaigns.
- Campaign membership.
- Invitations.
- Campaign characters.
- Campaign activity.
- Dice rolls.

The backend is authoritative.

The frontend must not be trusted to enforce permissions or calculate authoritative dice results.

# 2. API CONVENTIONS

Base path:

```text
/api
```

Use JSON for request and response bodies.

Use appropriate HTTP status codes.

All authenticated endpoints must verify the current user.

All incoming data must be validated.

Use pagination for potentially large collections.

Never expose password hashes, secrets, or unauthorised private data.

# 3. AUTHENTICATION ENDPOINTS

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/register | Register |
| POST | /auth/login | Login |
| POST | /auth/logout | Logout |
| GET | /auth/me | Current user |

## Registration

Request:

```json
{
  "email": "player@example.com",
  "username": "PlayerOne",
  "password": "example-password"
}
```

Requirements:

- Validate email.
- Validate username.
- Enforce password requirements.
- Prevent duplicate accounts.
- Hash passwords securely.

## Login

Request:

```json
{
  "email": "player@example.com",
  "password": "example-password"
}
```

The backend must authenticate the user and establish a secure session.

## Current user

Return safe account information.

Never return password hashes or session secrets.

# 4. USER ENDPOINTS

| Method | Endpoint | Purpose |
|---|---|---|
| PATCH | /users/me | Update current profile |

Users must not be able to update another user's profile through this endpoint.

# 5. PERSONAL CHARACTER ENDPOINTS

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /characters | List personal characters |
| POST | /characters | Create character |
| GET | /characters/:id | Get character |
| PATCH | /characters/:id | Update character |
| DELETE | /characters/:id | Delete character |
| POST | /characters/:id/duplicate | Duplicate character |

Requirements:

- Only the owner may access a personal character.
- Character data must be validated.
- Duplication must create an independent record.
- Deletion must not affect campaign copies.

# 6. CAMPAIGN ENDPOINTS

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /campaigns | List user's campaigns |
| POST | /campaigns | Create campaign |
| GET | /campaigns/:id | View campaign |
| PATCH | /campaigns/:id | Update campaign |
| DELETE | /campaigns/:id | Archive or delete campaign |

Only campaign members may access campaign information.

Only authorised GMs may modify campaign settings.

# 7. CAMPAIGN MEMBER ENDPOINTS

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /campaigns/:id/members | List members |
| DELETE | /campaigns/:id/members/:userId | Remove member |
| PATCH | /campaigns/:id/members/:userId | Change role where permitted |

The backend must validate campaign permissions.

A user must not be able to promote themselves to GM.

# 8. INVITATION ENDPOINTS

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /campaigns/:id/invitations | Create invitation |
| GET | /invitations/:code | Inspect invitation |
| POST | /invitations/:code/join | Join campaign |
| DELETE | /invitations/:id | Revoke invitation |

Invitation validation must check:

- Code validity.
- Expiration.
- Revocation.
- Remaining uses.
- Existing membership.
- Campaign status.

Invitation codes must be sufficiently difficult to guess.

# 9. CAMPAIGN CHARACTER ENDPOINTS

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /campaigns/:id/characters | List campaign characters |
| POST | /campaigns/:id/characters | Create campaign character |
| POST | /campaigns/:id/characters/from-personal/:characterId | Copy personal character |
| GET | /campaigns/:id/characters/:characterId | View character |
| PATCH | /campaigns/:id/characters/:characterId | Edit character |
| DELETE | /campaigns/:id/characters/:characterId | Remove character |

Requirements:

- Verify campaign membership.
- Verify character ownership.
- Enforce player and GM permissions.
- Validate character data.
- Maintain copy independence.
- Record important changes where appropriate.

# 10. ACTIVITY ENDPOINTS

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /campaigns/:id/activity | Retrieve activity |
| GET | /campaigns/:id/activity/:activityId | Retrieve one activity record |

The backend must filter private activity according to the current user's permissions.

Do not return private activity and rely on the frontend to hide it.

Support pagination.

# 11. CHAT ENDPOINTS

Chat may be submitted through Socket.IO.

If HTTP submission is implemented instead, keep the API contract consistent.

All chat messages must be:

- Authenticated.
- Validated.
- Associated with a campaign.
- Persisted.
- Associated with the actual authenticated user.

# 12. DICE ROLL ENDPOINTS

A roll may be submitted through Socket.IO or REST.

The backend must:

1. Authenticate the user.
2. Verify campaign membership.
3. Validate the requested roll.
4. Verify character access.
5. Apply approved game mechanics.
6. Generate dice results on the server.
7. Calculate the final result.
8. Persist the roll.
9. Return or broadcast the authorised result.

The browser must not supply an authoritative final result.

The exact request schema must follow the approved Dice and Roll Specification.

# 13. RESPONSE CONVENTIONS

Successful responses should use consistent JSON structures.

Example:

```json
{
  "data": {
    "id": "example-id",
    "name": "Example"
  }
}
```

Errors should use:

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have permission to perform this action."
  }
}
```

# 14. HTTP STATUS CODES

Use standard HTTP status codes.

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Created |
| 204 | Successful request with no response body |
| 400 | Invalid request |
| 401 | Unauthenticated |
| 403 | Forbidden |
| 404 | Not found |
| 409 | Conflict |
| 422 | Validation failure |
| 429 | Rate limited |
| 500 | Internal server error |

# 15. SOCKET.IO EVENTS

Suggested client events:

```text
campaign:join
campaign:leave
chat:send
roll:request
activity:request
```

Suggested server events:

```text
campaign:joined
campaign:error
chat:new
roll:new
activity:new
activity:history
```

The final event payloads must be documented before implementation.

# 16. SOCKET.IO SECURITY

- Authenticate every connection.
- Validate campaign membership before joining rooms.
- Validate every event payload.
- Do not trust client-supplied user IDs.
- Persist activity before broadcasting.
- Broadcast private activity only to authorised recipients.
- Handle disconnects.
- Allow recovery of missed activity.

# 17. PAGINATION

Activity and other potentially large lists should use pagination.

Prefer cursor-based pagination for chronological activity feeds.

The API should return:

- Records.
- Next cursor where applicable.
- Whether more records exist.

# 18. API VERSIONING

For the initial application, `/api` is sufficient.

If breaking changes become necessary, introduce explicit versioning.

Avoid changing endpoint behaviour silently.

# 19. API DOCUMENTATION MAINTENANCE

Update this document whenever:

- An endpoint is added.
- An endpoint is removed.
- A request schema changes.
- A response schema changes.
- Permissions change.
- A Socket.IO event changes.

The documentation must describe the actual implementation, not merely planned behaviour.

# 20. API ACCEPTANCE CRITERIA

- All protected routes authenticate users.
- All campaign routes enforce membership.
- All character routes enforce ownership and permissions.
- Invitation routes validate invitation state.
- Private activity is filtered on the backend.
- Dice results are calculated by the server.
- Errors use consistent response structures.
- Important endpoints have integration tests.