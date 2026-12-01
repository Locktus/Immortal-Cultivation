# IMMORTAL CULTIVATION
# Testing Guide

**Document:** Testing Guide  
**Version:** 1.0  
**Purpose:** Establish testing standards for the application.

---

# 1. PURPOSE

Testing is a required part of development.

The application must be tested continuously rather than waiting until the final release.

Tests must cover:

- Frontend behaviour.
- Backend functionality.
- Database operations.
- Authentication.
- Authorisation.
- Game rules.
- Dice calculations.
- Real-time communication.
- Data persistence.

# 2. TESTING TOOLS

Use:

| Tool | Purpose |
|---|---|
| Vitest | Unit testing |
| React Testing Library | Frontend component testing |
| Supertest | API integration testing |
| Playwright | End-to-end testing |

Do not add unnecessary testing frameworks.

# 3. TESTING LEVELS

## 3.1 Unit tests

Test individual functions and modules.

Examples:

- Character validation.
- Point calculations.
- Prerequisite checking.
- Permission evaluation.
- Dice calculations.
- Invitation validation.

Unit tests should be fast and isolated.

## 3.2 Integration tests

Test interactions between application components.

Examples:

- Registration and database persistence.
- Character creation and validation.
- Campaign creation and membership.
- Invitation joining.
- Campaign character copying.
- Activity persistence.
- Roll creation.

## 3.3 End-to-end tests

Test complete user journeys through the application.

Use realistic test accounts and separate browser contexts where appropriate.

# 4. TEST ENVIRONMENT

Use a dedicated test database.

Do not run destructive test operations against production data.

Tests should:

- Use predictable fixtures.
- Clean up test data.
- Avoid relying on execution order.
- Avoid external services unless specifically required.
- Produce reproducible results.

# 5. AUTHENTICATION TESTS

Test:

- Successful registration.
- Invalid registration.
- Duplicate email.
- Successful login.
- Incorrect password.
- Logout.
- Access to protected endpoints.
- Session expiration or invalidation.
- User isolation.

# 6. CHARACTER TESTS

Test:

- Creating a personal character.
- Retrieving a personal character.
- Updating a personal character.
- Duplicating a personal character.
- Deleting a personal character.
- Invalid character data.
- Accessing another user's character.

Verify that personal character ownership is enforced.

# 7. CAMPAIGN TESTS

Test:

- Creating a campaign.
- Listing campaigns.
- Updating campaign details.
- Campaign membership.
- GM permissions.
- Player permissions.
- Removing a member.
- Campaign access isolation.

# 8. INVITATION TESTS

Test:

- Creating an invitation.
- Joining through a valid invitation.
- Expired invitation.
- Revoked invitation.
- Invalid invitation.
- Invitation use limits.
- Existing member joining again.
- Unauthorised invitation management.

# 9. CAMPAIGN CHARACTER COPY TESTS

These tests are particularly important.

Test:

1. Create a personal character.
2. Add it to Campaign A.
3. Add it to Campaign B.
4. Edit the Campaign A copy.
5. Confirm the personal original is unchanged.
6. Confirm Campaign B is unchanged.
7. Delete Campaign A copy.
8. Confirm the original still exists.
9. Confirm Campaign B copy still exists.

Also test that players cannot edit other players' campaign characters.

Test that the GM can edit campaign characters.

# 10. CHARACTER CREATION TESTS

Use verified rulebook examples.

Test:

- Wizard navigation.
- Saving progress.
- Resuming progress.
- Point expenditure.
- Prerequisites.
- Automatic benefits.
- Derived values.
- Invalid selections.
- Backend validation.
- Final character creation.

Do not write tests based on unverified game mechanics.

# 11. DICE TESTS

Test:

- Valid roll requests.
- Invalid roll requests.
- Server-side random generation.
- Verified roll formulas.
- Modifier calculations.
- Result calculation.
- Persistence.
- Character association.
- Public visibility.
- Private visibility.
- User identity validation.

Use deterministic test methods when testing calculations.

Do not require random dice outcomes to match a particular result unless the random source is controlled by the test.

# 12. PRIVATE ROLL SECURITY TESTS

Use at least three users:

- GM.
- Player A.
- Player B.

Test:

1. Player A makes a private roll.
2. Player A can retrieve the roll.
3. GM can retrieve the roll.
4. Player B cannot retrieve the roll.
5. Player B does not receive the roll through Socket.IO.
6. The public activity endpoint does not expose the roll.
7. A user cannot change another user's roll visibility.

The test must verify backend responses and real-time events.

# 13. CHAT TESTS

Test:

- Sending a message.
- Receiving a message.
- Message persistence.
- Sender identification.
- Campaign membership.
- Invalid message content.
- Reconnection.
- Activity history retrieval.

# 14. SOCKET.IO TESTS

Test:

- Authenticated connections.
- Unauthenticated connections.
- Campaign room membership.
- Non-member access attempts.
- Public event delivery.
- Private event delivery.
- Reconnection.
- Disconnect handling.

# 15. DATABASE TESTS

Test:

- Migrations.
- Foreign keys.
- Unique constraints.
- Transactions.
- Character copy independence.
- Activity persistence.
- Database restart persistence.
- Appropriate deletion behaviour.

# 16. SECURITY TESTS

Test:

- Unauthenticated API access.
- Cross-user access.
- Cross-campaign access.
- Privilege escalation.
- Forged user IDs.
- Forged dice results.
- Private data leakage.
- Malformed request payloads.
- Invitation guessing and misuse.
- Rate limiting where implemented.

# 17. RESPONSIVE TESTING

Test at representative viewport sizes.

Check:

- Navigation.
- Dashboard.
- Character sheets.
- Character wizard.
- Campaign pages.
- Chat.
- Roll controls.
- Forms.
- Tables.

The application should remain usable on mobile.

# 18. MINIMUM END-TO-END USER JOURNEY

Create a Playwright test covering:

1. Register User A.
2. Register User B.
3. User A creates a campaign.
4. User A invites User B.
5. User B joins.
6. User B creates or assigns a character.
7. User B edits the character.
8. User A edits the character as GM.
9. Both users exchange messages.
10. User B makes a public roll.
11. User B makes a private roll.
12. Confirm User A can see the private roll as GM.
13. Confirm an unauthorised player cannot see the private roll.

# 19. TEST EXECUTION

Run relevant tests after each task.

Before a phase is marked complete, run the complete relevant test suite.

Also run:

- TypeScript checks.
- Linting.
- Production build.

Never claim tests passed without running them.

# 20. BUG REPORT TEMPLATE

When a test fails, record:

**Title:**

**Affected feature:**

**Steps to reproduce:**

1.

2.

3.

**Expected result:**

**Actual result:**

**Error output:**

**Likely cause:**

**Fix:**

**Regression test added:**

# 21. VERSION 1 TESTING REQUIREMENTS

Before release:

- Critical user journeys pass.
- Authentication tests pass.
- Permissions tests pass.
- Character copy tests pass.
- Private roll tests pass.
- Game calculation tests pass.
- Chat tests pass.
- Database persistence tests pass.
- Production build succeeds.
- Mobile testing is complete.

Critical security failures must be fixed before release.