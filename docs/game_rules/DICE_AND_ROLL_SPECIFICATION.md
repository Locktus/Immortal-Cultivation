# IMMORTAL CULTIVATION
# Dice and Roll Specification

**Document:** Dice and Roll Specification  
**Version:** 1.0  
**Status:** Core Rulebook rules verified for Core Rolls and Power Level combat

---

# 1. PURPOSE

This document defines the technical requirements for the Immortal Cultivation dice and roll system.

It describes how users request rolls, how the backend processes them, how results are stored, and how visibility is enforced.

It does not establish the game's actual roll formulas.

All roll mechanics must be verified against the Immortal Cultivation Core Rulebook.

# 2. CORE REQUIREMENTS

The dice system must:

- Support campaign-based rolls.
- Support character-associated rolls.
- Support public rolls.
- Support private rolls.
- Calculate results on the server.
- Persist roll records.
- Display roll history.
- Enforce visibility permissions.
- Support real-time result delivery.
- Prevent forged results.

# 3. ROLL TYPES

The application should support the roll types established by the Core Rulebook.

Create a structured roll type registry.

For each roll type, document:

- Stable ID.
- Official name.
- Description.
- Applicable attributes or values.
- Dice expression or calculation method.
- Modifiers.
- Success conditions.
- Special cases.
- Source reference.

Do not create roll types based on assumptions.

# 4. VERIFIED CORE ROLL RULES

Source: *Immortal Cultivation Core Rulebook*, Chapters 2 and 4.

| Item | Verified value |
|---|---|
| Base dice | 1d20 |
| Modifier | Stat Rank +1 for a half-rank marker + Realm Bonus + applicable Talent bonus + other approved modifiers |
| Talent bonus | Inferior +0, Average +1, Superior +2, Supreme +3, Saint +4, God +5 |
| Success condition | Meet or exceed the Difficulty Number |
| Degrees | Fail by 5+: Complication; fail by 1–4: Simple Failure; exact: Narrow Success; exceed by 1–4: Clean Success; 5–9: Strong Success; 10+: Exceptional |
| Advantage / Pressure | Roll 2d20 and keep higher / lower, respectively |
| Source reference | Core Rulebook, Chapters 2 and 4 |

Talent bonuses are not added to combat Power Level. The server generates dice and computes results; the client cannot provide dice values or final totals.

## Power Level Combat

Source: *Immortal Cultivation Core Rulebook*, Chapter 12 and Appendix A.

Each side computes Base PL as the relevant Stat Rank multiplied by Realm Bonus. Apply pooled percentage bonuses, then multiplicative factors, then flat modifiers, then the speed-based dice. The higher Final PL wins. Talents are not added to PL.

Attack Speed rank advantage sets each side's dice: no advantage is 1d20 each; one rank gives the faster side 2d20 keep higher; two ranks gives the faster side 2d20 add; three or more gives the faster side 2d20 add and the slower side 2d20 keep lower. Advantage moves one step up the ladder and Pressure one step down. Each major realm above the opponent adds 2 effective Attack Speed ranks. Realm suppression multiplies the lower-realm side's PL by 0.7 for a one-realm gap or 0.5 for a two-realm gap.

Margin percentage is `(winner Final PL - loser Final PL) / loser Final PL * 100`. Damage is based on severity: 1–10% is `1d6 + damage rank`, 11–30% is `2d8 + damage rank`, 31–60% is `3d10 + damage rank`, and 61% or more is `4d12 + damage rank`. Physical attacks use Physical Damage rank; spells and techniques use Spirit Energy Control rank. Defense does not reduce this Stamina damage.

These fields must be completed before the authoritative roll engine is approved.

# 5. ROLL REQUEST STRUCTURE

The frontend should submit a request describing the desired roll.

A generic structure may look like:

```ts
interface RollRequest {
  campaignId: string;
  characterId?: string;
  rollTypeId: string;
  description?: string;
  visibility: "PUBLIC" | "PRIVATE";
  parameters?: Record<string, unknown>;
}
```

This is a technical example.

The final request schema must be defined by the actual roll mechanics.

The frontend must not submit an authoritative final result.

# 6. SERVER-SIDE PROCESSING

The server must perform the following operations:

1. Authenticate the user.
2. Verify campaign membership.
3. Validate the roll request.
4. Verify access to the selected character.
5. Load relevant character information.
6. Apply the approved roll rules.
7. Generate random dice results.
8. Calculate the final outcome.
9. Save the roll.
10. Deliver the result to authorised recipients.

# 7. ROLL PROCESS DIAGRAM

```mermaid
flowchart TD
    A[Roll Request]
    B[Authenticate User]
    C[Verify Campaign Membership]
    D[Validate Request]
    E[Load Character Data]
    F[Apply Approved Rules]
    G[Generate Server Dice]
    H[Calculate Outcome]
    I[Persist Roll]
    J{Visibility}
    K[Broadcast Public Result]
    L[Deliver to Player and GM]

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

# 8. RANDOM NUMBER GENERATION

Use a cryptographically secure random number generator available in the server runtime.

Do not use browser-generated dice results as authoritative results.

Do not accept client-supplied dice values.

The server should record the individual dice results used in the roll.

# 9. ROLL RECORD

A roll record should contain sufficient information to reconstruct and display the result.

Suggested fields:

```ts
interface RollRecord {
  id: string;
  campaignId: string;
  userId: string;
  characterId?: string;
  rollTypeId: string;
  description?: string;
  visibility: "PUBLIC" | "PRIVATE";
  diceResults: number[];
  modifiers: Record<string, number>;
  finalResult: unknown;
  rulesVersion: string;
  createdAt: string;
}
```

The actual result structure must be defined by the approved Core Roll rules.

# 10. VISIBILITY

## Public

A public roll is visible to all members of the campaign.

## Private

A private roll is visible only to:

- The user who made it.
- The campaign GM.

The backend must enforce visibility when retrieving activity.

The backend must also enforce visibility when broadcasting Socket.IO events.

Never send private roll information to a general campaign room.

# 11. PRIVATE ROLL DELIVERY

Use an authorised delivery strategy.

Possible approaches:

- Send the private event directly to the GM and creator.
- Use a restricted Socket.IO room containing only authorised recipients.

Do not assume that hiding a roll in the frontend makes it private.

# 12. ROLL HISTORY

Users should be able to view rolls they are authorised to access.

The roll history should support:

- Chronological ordering.
- Pagination.
- Character association.
- Roll type.
- Description.
- Visibility.
- Result.

The GM should be able to review all campaign rolls.

# 13. ERROR HANDLING

The roll system must handle:

- Invalid roll type.
- Invalid character.
- Character not belonging to the campaign.
- Unauthorised user.
- Invalid parameters.
- Missing rules definition.
- Calculation failure.
- Database failure.

Do not return partial or fabricated roll results.

# 14. TESTING

Create tests for:

- Dice generation.
- Formula correctness.
- Modifier application.
- Success evaluation.
- Boundary conditions.
- Invalid requests.
- Public visibility.
- Private visibility.
- User identity enforcement.
- Character access.
- Persistence.

Private roll tests must verify that unauthorised users cannot retrieve or receive private roll data.

# 15. RULES VERIFICATION CHECKLIST

Before the roll engine is approved:

- [ ] Core Roll formula has been extracted.
- [ ] Dice mechanics have been verified.
- [ ] Attribute interactions have been verified.
- [ ] Modifiers have been verified.
- [ ] Success conditions have been verified.
- [ ] Special cases have been documented.
- [ ] Example rolls have been tested.
- [ ] Project owner has approved the implementation.

# 16. FINAL REQUIREMENT

The roll system must produce results according to the actual Immortal Cultivation rules.

Do not invent formulas or simplify rules without approval.

The backend is the authority for roll generation, calculation, persistence, and visibility.