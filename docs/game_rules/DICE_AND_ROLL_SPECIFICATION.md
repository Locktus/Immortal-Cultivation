# IMMORTAL CULTIVATION
# Dice and Roll Specification

**Document:** Dice and Roll Specification  
**Version:** 1.0  
**Status:** Core Rulebook rules verified for Core Rolls and Power Level combat; **`CONFLICT_REGISTER.md`** for source conflicts; `Known limitation C18`

---

# 1. PURPOSE

This document records verified Core Roll and Power Level combat mechanics and the current technical contract for campaign rolls.

It describes how users request rolls, how the backend processes them, how results are stored, and how visibility is enforced.

Other roll types remain out of scope until their rules are verified against the official source documents.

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

The current implementation supports these verified roll types:

| ID | Name | Calculation | Current delivery |
|---|---|---|---|
| `core-roll` | Core Roll | `1d20 + stat + half-rank + Realm Bonus + applicable Talent bonus + other modifier` | REST and Socket.IO |
| `combat-clash` | Power Level Clash | Contested PL with speed dice, followed by margin severity and damage | REST and Socket.IO |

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
| Talent bonus | Inferior +0, Average +1, Superior +2, Supreme +3, Saint +5, God +8 |
| Success condition | Meet or exceed the Difficulty Number |
| Degrees | Fail by 5+: Complication; fail by 1–4: Simple Failure; exact: Narrow Success; exceed by 1–4: Clean Success; 5–9: Strong Success; 10+: Exceptional |
| Advantage / Pressure | Roll 2d20 and keep higher / lower, respectively |

**Advantage/Pressure model (Phase 0 C16):** Advantage/Pressure is not a single mutually-exclusive enum only. Both `condition` (`NORMAL`/`ADVANTAGE`/`PRESSURE`) and optional named `advantageSources[]` / `pressureSources[]` are accepted on Core Roll and on each combat side. Sources **never stack**; `condition` counts as one source. If any Advantage source and any Pressure source are present on the same roll/side, they **cancel** before dice are chosen → single `1d20` (Core Roll) / no ladder shift (combat). The resolved `condition`, `conditionCancelled`, `advantageSources`, `pressureSources`, `advantageCount`, `pressureCount` are returned and persisted. Resolution is `resolveRollCondition()`.
| Source reference | Core Rulebook, Chapters 2 and 4 |

Talent bonuses are not added to combat Power Level. The server generates dice and computes results; the client cannot provide dice values or final totals.

## Power Level Combat

Source: *Immortal Cultivation Core Rulebook*, Chapter 12 and Appendix A.

Each side computes Base PL as the relevant Stat Rank multiplied by Realm Bonus. Apply pooled percentage bonuses, then multiplicative factors, then flat modifiers, then the speed-based dice. The higher Final PL wins. Talents are not added to PL.

The combat dice ladder from worst to best is `2d20 keep lower`, `1d20`, `2d20 keep higher`, `2d20 add`. Attack Speed rank advantage sets each side's starting position: no advantage is 1d20 each; one rank gives the faster side 2d20 keep higher; two ranks gives the faster side 2d20 add; three or more gives the faster side 2d20 add and the slower side 2d20 keep lower. Advantage moves one step up the ladder and Pressure one step down. Each major realm above the opponent adds 2 effective Attack Speed ranks. Realm suppression multiplies the lower-realm side's PL by 0.7 for a one-realm gap or 0.5 for a two-realm gap.

Margin percentage is `(winner Final PL - loser Final PL) / loser Final PL * 100`. Damage is based on severity: 1–10% is `1d6 + damage rank`, 11–30% is `2d8 + damage rank`, 31–60% is `3d10 + damage rank`, and 61% or more is `4d12 + damage rank`. Physical attacks use Physical Damage rank; spells and techniques use Spirit Energy Control rank. Defense does not reduce this Stamina damage.

# 5. ROLL REQUEST STRUCTURE

The current REST Core Roll request is:

```ts
interface CoreRollRequest {
  rollTypeId: "core-roll"; // defaults to "core-roll" when omitted
  characterId?: string;
  description?: string;
  stat: "strength" | "agility" | "willpower";
  statRank: number; // Rank integer 1..7; Overflow is separate, see statOverflow
  statOverflow?: number; // Rank above 7; +1 to rolls per rank, never raises Rank for PL/derived (Core Rulebook Ch.4 Overflow; Body Manual Part II)
  statHalfRank?: boolean;
  realmBonus: number; // +1..+28
  talentBonus: 0 | 1 | 2 | 3 | 5 | 8; // Inferior/Average/Superior/Supreme/Saint/God
  talentHalfRank?: boolean; // half-rank in the Talent: +1 to rolls, no step change
  otherModifier?: number;
  difficultyNumber: number;
  condition?: "NORMAL" | "ADVANTAGE" | "PRESSURE"; // default NORMAL
  advantageSources?: string[]; // named Advantage sources; never stack; cancels with Pressure
  pressureSources?: string[];  // named Pressure sources; never stack; cancels with Advantage
  visibility: "PUBLIC" | "PRIVATE";
}
```

The current `combat-clash` request is accepted on **REST and Socket.IO** and includes attacker and defender stat ranks, Realm Bonuses, percentage and multiplicative modifiers, flat modifiers, Attack Speed and damage ranks, conditions, realm-gap information, optional character association, and visibility. Its dice and final results are generated by the server. The same shared schemas are used for both transports (`server/src/schemas/rolls.ts`).

```ts
type CombatCondition = "NORMAL" | "ADVANTAGE" | "PRESSURE";

interface PercentageBonus { source: string; percent: number; }   // pooled into one multiplier
interface CombatMultiplier { source: string; multiplier: number; } // recorded provenance; applied in order

interface CombatSide {
  name: string;
  statRank: number;          // Rank integer 1..7; PL uses min(rank, 7)
  statOverflow?: number;     // Rank above 7; does NOT raise PL (Rank cap 7); +1 to rolls per rank
  realmBonus: number;        // +1..+28
  percentageBonuses: PercentageBonus[]; // Combo Synergy, Environmental Resonance, ... pooled
  multipliers: CombatMultiplier[];      // elemental ×1.2/×0.8, realm suppression, ×1.3, Vital ×1.2/Hollowed ×0.7, ... own PL only
  flatModifier: number;                 // technique/art/spell grade, equipment, weapon proficiency, weak point, ...
  attackSpeedRank: number;
  damageRank: number;                   // Physical Damage rank, or Spirit Energy Control rank for spells/techniques
  condition: CombatCondition;
  advantageSources?: string[]; // named Advantage sources; never stack; cancels with Pressure on THIS side
  pressureSources?: string[];  // named Pressure sources; never stack; cancels with Advantage on THIS side
}

interface CombatClashRequest {
  rollTypeId: "combat-clash";
  characterId?: string;                 // validated; caller must own it or be GM
  description?: string;
  visibility: "PUBLIC" | "PRIVATE";
  attacker: CombatSide;
  defender: CombatSide;
  realmAdvantageSide: "NONE" | "ATTACKER" | "DEFENDER";
  realmGap: 0 | 1 | 2;                  // 3+ major realms is a scene, not a fight; see Core Rulebook Ch.6/12
}
```

**Transport details (Phase 0 C15):**

- **REST:** `POST /api/campaigns/:id/rolls`. The campaign ID is the URL path parameter `:id`, **not** a body field. The body selects `rollTypeId: "core-roll"` (default) or `"combat-clash"`. Authentication, campaign membership, `visibility` + `allowPlayerPrivateRolls` for `PRIVATE`, and `characterId` ownership are enforced. Response: `201 { roll: { id, campaignId, userId, username, characterId, visibility, content, createdAt } }`, where `content` carries the full server-computed breakdown (`rollTypeId`, `rulesVersion`, ...). Persisted before returning; retrievable via `GET /api/campaigns/:id/rolls` and `GET /api/campaigns/:id/activity`.
- **Socket.IO:** `roll:submit`. The campaign ID is `campaignId` in the payload; everything else matches the REST `combat-clash` shape. Shared schemas add `campaignId`. Result is persisted then emitted as `roll:new` to `campaign:<id>` for `PUBLIC`, or only to `user:<id>` + `gm:<id>` for `PRIVATE`. `roll:error` on rejection. (REST does not itself emit socket events; `roll:submit` is the realtime transport. See Phase 0 C23.)
- **Realm-gap rule:** `realmAdvantageSide === "NONE"` iff `realmGap === 0`; `realmGap` 1 applies ×0.7, 2 applies ×0.5 to the lower-realm side's PL and +2 effective Attack Speed per major realm to the higher-realm side.
- **`combat-clash` and `core-roll` share** `server/src/schemas/rolls.ts` (`CoreRollSchema`, `CombatClashSchema`, `SocketCoreRollSchema`, `SocketCombatClashSchema`) so REST and Socket.IO validate identically (Phase 0 C12).

**Known limitation (tracked as Phase 0 C18):** roll requests currently accept stat and modifier inputs from the client. The server validates these inputs and generates the dice, but it does not yet resolve them from canonical character data. The client must never submit dice values or a final result.

# 6. SERVER-SIDE PROCESSING

The current server performs these operations:

1. Authenticate the user.
2. Verify campaign membership.
3. Validate the roll request.
4. Verify access to the selected character.
5. Validate submitted stats/modifiers (deriving them from the character remains a tracked limitation).
6. Apply the verified roll rules.
7. Generate cryptographically secure dice results.
8. Calculate the final outcome.
9. Save the roll.
10. Deliver the result to authorised recipients according to visibility.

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
  rollTypeId: "core-roll" | "combat-clash";
  description?: string;
  visibility: "PUBLIC" | "PRIVATE";
  content: Record<string, unknown>;
  rulesVersion: string;
  createdAt: string;
}
```

For `core-roll`, content records `rollTypeId`, `description`, `stat`, `modifiers` (`statRank`, `statOverflow`, `statHalfRank`, `realmBonus`, `talentBonus`, `talentHalfRank`, `otherModifier`), `condition`, `diceResults`, `keptDie`, `finalModifier`, `total`, `difficultyNumber`, `margin`, `degree`, and `rulesVersion`. For `combat-clash`, content records `rollTypeId`, `description`, both sides' full PL breakdowns (`basePowerLevel`, `statRank`, `statOverflow`, `percentageBonuses`, `percentageTotal`, `multipliers`, `multiplicativeFactor`, `realmSuppressionFactor`, `combinedMultiplier`, `flatModifier`, `dice`, `diceMode`, `diceTotal`, `finalPowerLevel`, `damageRank`, `name`), `winner` (`ATTACKER` / `DEFENDER` / `DRAW`), `marginPercent` (`null` when `UNRESOLVED`), `severity` (`NARROW VICTORY` / `DECISIVE VICTORY` / `CRUSHING VICTORY` / `OVERWHELMING` / `DRAW` / `UNRESOLVED`), `complication`, `requiresGmRuling`, optional `damage` (`target`, `dice`, `damageRank`, `total`, `null` on draw/unresolved), and `rulesVersion`.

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

- [x] Core Roll formula has been extracted.
- [x] Core and combat dice mechanics have been verified.
- [x] Attribute and Talent interactions have been verified.
- [x] Modifiers and success conditions have been verified.
- [x] Combat severity and damage rules have been documented.
- [x] Example rolls and calculation boundaries have tests.
- [x] Project owner has approved this Phase 0 correction.

# 16. FINAL REQUIREMENT

The roll system must produce results according to the actual Immortal Cultivation rules.

Do not invent formulas or simplify rules without approval.

The backend is the authority for roll generation, calculation, persistence, and visibility.