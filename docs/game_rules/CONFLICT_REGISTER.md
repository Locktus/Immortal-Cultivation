# Immortal Cultivation — Rules Conflict Register

**Document:** Rules Conflict Register
**Version:** 1.0
**Status:** Living document — record every disagreement; resolve with project owner; **never silently invent.**
**Phase:** P0.21 (Correctness + conflict register)
**Companion:** `CORE_MECHANICS_COMPLETENESS_ROADMAP.md` §1A/§1B; `docs/game_rules/*`

---

## 0. Standing policy (no exceptions)

- **Never invent mechanics.** Implement only what official documents or *approved* specifications say. Unclear → **unresolved**, implement surrounding system, **ask owner.** Label allowed placeholders; never mistake for official.
- **Authority order** (repo + books): **Cultivator's Codex governs where it differs from Core Rulebook**; **Body Cultivator Manual governs body cultivation where it conflicts** (and is a **playtest draft**); **The Pavilion** = technique/art/spell/body-manual catalog; **Core Rulebook** = general system; `docs/game_rules/*` = app-framework + verified extracts. **Missing supplements must be flagged, not guessed.**
- **Flag conflicts.** Two sources disagree + no authority → record here; resolve with **owner approval**; don't silently choose. `COPILOT_INSTRUCTIONS.md`: "flag the conflict for the project owner."
- **Provenance/status.** Keep `rulesStatus`/`rulesVersion`. Recognized statuses: `NOT_REVIEWED`, `SOURCE_IDENTIFIED`, `RULE_EXTRACTED`, `GM_RULING`, `HOUSE_RULE`, `UNRESOLVED`, `PLACEHOLDER`, `PENDING_RULE_APPROVAL`, `COMPLETE`. (`PENDING_RULE_APPROVAL` creation + `COMPLETE` from shared `CharacterCreationStatus`.)
- **No silent change.** Not silently change existing character data on rules updates; `rulesVersion` + `CharacterHistory`. 

---

## 1. Reference authority + sources present

**`docs/reference/*.docx` (present, authoritative where applicable):**
1. `Immortal_Cultivation_Core_Rulebook_Final.docx` — **Core Rulebook Final** (general system; Ch.1–19 + Appendices).
2. `Cultivator's Codex (Working Draft).docx` — **working draft**; **governs over Core where it differs**; `UNRESOLVED` possible; flag.
3. `Body Cultivator Manual.docx` — **playtest draft**; **governs body cultivation where it conflicts** (incl. Core); **Part V "Changes to Other Books"** + **open playtest questions**; `not invented`.
4. `The Pavilion.docx` — catalog + writing guides + `Roll of Names`; `UNRESOLVED` seeds; `not invented`.

**App specs** `docs/game_rules/*`, `docs/API_SPECIFICATION`, `docs/DATABASE_SPECIFICATION`, `docs/ARCHITECTURE`, `docs/WEBSITE_PROJECT_SPECIFICATION`, `docs/development/*`, `COPILOT_INSTRUCTIONS.md`; `shared/*`; `server/src/rules/*` + `server/src/schemas/rolls.ts`.

### Status notes (not conflicts; clarity)
- `docs/game_rules/DICE_AND_ROLL_SPECIFICATION` — **Core Rulebook verified for Core Rolls + Power Level combat**; C15/C16 done; `Known limitation C18`; **not invented**. (Earlier "Framework — requires verification" superseded; `combat-clash` REST+socket.)
- `docs/game_rules/CHARACTER_CREATION_SPECIFICATION` — **"Framework — Requires Cultivator's Codex Verification"**; app behavior, not unverified mechanics; `UNRESOLVED`.
- `docs/game_rules/GAME_RULES_DATA_SPECIFICATION` — **"Framework — Requires Rules Verification"**; **does not invent**; unresolved marked; `RULE_EXTRACTED`; `HOUSE_RULE`.
- `COPILOT_INSTRUCTIONS.md` "Framework ... Requires verification" lines vs `DICE` verified — scope differs; conflict noted; `docs/game_rules` + books authoritative.

---

## 2. Missing supplements / absent sources (flag; don't invent catalog)

Referenced but **not in `docs/reference`**; structure may be implemented, **content not invented**; obtain for full coverage:

- **Crafting Guide** (Ch.14; Artifact Forging/Alchemy/Talisman in depth; recipes/materials/tools/masters; `not invented`).
- **Bestiary & Antagonists** (Ch.19; creatures/rivals/stat blocks; `not invented`).
- **Setting** supplement (world; demons/ascended origin; `Setting` `onDelete`…; `not invented`).
- **Immortal World / Beyond Ascension** expansion (Ch.6 "Peak of Ascension no further stage... Insight... XP nothing left"; body `Godly Force`+theory; **not invented**).
- **Disciple & Sect** / school expansion (teaching; founding school; `not invented`).
- **Body Manual Part V** references `[Body Manual]`,`[Crafting Guide]`,`[Bestiary]`,`[Setting]`; **Body itself present**.
- **Crafting Guide vs Core Ch14/15/16** will need reconciliation when obtained.

---

## 3. Conflicts (Core ↔ Codex ↔ Body ↔ Pavilion ↔ code/docs)

Status: **RESOLVED (book authority)** / **CODE-ALIGNED** / **NEEDS OWNER**. `C#` references `CORE_MECHANICS_COMPLETENESS_ROADMAP`.

| # | Conflict | Sources | Recommended | Status |
|---|---|---|---|---|
| 1 | **Talent roll bonus Saint/God.** Book **+5/+8** vs code cap 5 vs doc "Saint +4, God +5". | Core Ch.4; `schemas/rolls.ts`; `DICE…`. | **+5/+8**, cap 8, `TALENT_ROLL_BONUS`. (C1/C3) | **CODE-ALIGNED** (`talentRollBonusSchema [0,1,2,3,5,8]`, doc fixed) |
| 2 | **Comprehension discount Saint/God.** Book **−5/−6** vs −4/−5. | Core Ch.4/7; `progression.ts`. | **−5/−6**, min1, `cultivation` always 3 undiscounted. (C2) | **CODE-ALIGNED** |
| 3 | **`hunter`.** Core table **+1 Agility**; **Codex +½**; code +½. | Core Ch.5; Codex; `character-creation.ts`. | **Codex governs**; flag Core↔Codex; re-check all Codex vs Core. | **NEEDS OWNER** (code follows Codex) |
| 4 | **`cultivation-family`.** Core Qi Gathering **Peak +4**; **Codex Qi Gathering Upper +3 @4CP / Peak +4 @5CP**; Body says change Core; code `realm-qi-peak`@4. | Core Ch.5; Codex; Body Part V; `character-creation.ts`. | **Codex + Body**; Upper/Peak; 4/5CP. | **NEEDS OWNER** (code follows Core; P0.17 note; P2 fix planned) |
| 5 | **`martial-family`.** Core Mortal Flesh **Peak + Spirit @4**; **Codex + Body Upper @4 / Peak @5 + Spirit body + household physician + 3 Normal slots**; Body adds Martial Family; code Core version. | Core Ch.5; Codex; Body Part IV/V; `character-creation.ts`. | **Codex + Body**; spirit body manual; regimen. | **NEEDS OWNER** (P2/P7 planned) |
| 6 | **`reincarnator`.** Core random **Rank-3 physique** + Heaven +5CP + hardship + free physique; **Codex only Heaven + hardship**; code `requires-hardship` inert; no random roll. | Core Ch.5 Appendix C; Codex; `character-creation.ts`. | flag Core↔Codex; **Codex governs**; implement hardship; decide random physique. | **NEEDS OWNER** |
| 7 | **Weapon Heart / Weapon Will naming.** Codex **Weapon Heart** +1 & **Weapon Will** +2; Core **Sword/Spear Heart** +1 & **Sword/Spear Will** +2; Ch.4 **Weapon Specialty per weapon**; code `weapon-heart`/`weapon-will`. | Core Ch.4/5; Codex; `character-creation.ts`. | pick authority; **Codex governs**; per-weapon Weapon Specialty separate. | **NEEDS OWNER** |
| 8 | **`burden-of-debt`.** Core +3CP −1/−1/−1 lifespan 30; **Codex** half-rate lifespan until Nascent Soul; no lifespan in code. | Core Ch.5; Codex; `character-creation.ts`. | **Codex**; then implement lifespan. | **NEEDS OWNER** (lifespan P4 planned) |
| 9 | **Stamina.** Core S×10 + body ×15 + Golden Body ×30 + physique + "modified by body stage"; **Body** restates + Overflow/flat gifts/Chronic sealed; code ×10/**×15**. | Core Ch.4; Body Part II/Part V; `character-calculations.ts`. | Body + Core; nothing invented; `Chronic Illness`; Overflow; flat Stamina; Sarira/Golden Body. (C4/C20; P2/P7 planned) | **NEEDS OWNER** (gap not full conflict) |
| 10 | **Martial Art Talent (body).** Core wording "milestones" vs **Body +1 completing Bone-Refining + rewards**; Body Part V says change Core; code not tracked. | Core Ch.4/6; Body; `progression.ts`. | **Body**; +1 completing Bone-Refining; rewards; not Insight. | **RESOLVED (body authority)** / gap |
| 11 | **`Grandmaster`.** Book **GM-set**; code ×1 / `MASTERY_MULTIPLIERS.Grandmaster=1`. | Core Ch.7/9/10; `progression.ts`. | GM hook; no invented multiplier. | **NEEDS OWNER** |
| 12 | **Spirit-stone XP scaling.** Core Ch.17 Low 10 / **Mid 50** / High 100 / Superior 1000 (but 10 Low=1 Mid=**100**); **Body Part V says fix Mid→100**; nothing in code. | Core Ch.16/17 Appendix A; Body Part V. | corrected ratios; `10Low=100XP`, `1Mid=100`, `1High=1000`, `1Superior=10000`; nothing invented. | **RESOLVED (body authority)** / gap (P8) |
| 13 | **Treasure flat-XP table.** Core Ch.16 R1 `2000`/`+200` sample vs `13,500`...; Appendix A "Mid-purity Rank N ≈ Lower XP"; Body says add body + fix stones. | Core Ch.16 Appendix A; Body Part V. | reconcile; Body for body; sample treasures separate. | **NEEDS OWNER** |
| 14 | **Core ↔ Body lifespan.** Core body 200→500→1500 + "stops aging at last stage"; **Body 200/500/1500/2000 + Godly Force + Eternal Ancient Imperishable Body**; Body says change; body ladder Core ends Golden Body, Body adds theory. | Core Ch.6; Body; Body Part V. | **Body**; theory above Golden Body **fiction-only no numbers**; Core ends Ascension; not invented. | **RESOLVED (body authority)** |
| 15 | **Cultivation Family spirit vs body.** Body says Cultivation Family + body needs GM approval; "spirit technique" + body... | Core; Codex; Body Part IV. | GM approval; flag. | **NEEDS OWNER** |
| 16 | **`Pure Yin/Pure Yang`.** Core "while chaste" + Codex fiction; no mechanic to track. | Core Ch.5; Codex; Pavilion dual. | ×2 DCR; `not invented`; tracking hook. | **NEEDS OWNER** |
| 17 | **Spell `Pressure`.** Spell >1 Rank above realm at **Pressure** vs realm suppression `realmGap`; `realmAdvantageSide`. | Core Ch.10; `schemas/rolls.ts`. | separate spell rule; don't conflate. | **NEEDS OWNER** |
| 18 | **Spirit Energy vs Vital Energy.** Body says distinct, **not convertible**, dual pools. | Core; Body Part III; `progression.vitalityEnergy`. | model both; not convert. | **RESOLVED (book)** / gap |
| 19 | **Advantage + Pressure cancel.** Book cancel; code single enum. | Core Ch.2/12. | **C16** `advantageSources`/`pressureSources` + `resolveRollCondition`. | **CODE-ALIGNED** |
| 20 | **Power-Level tie vs contested-core tie.** PL `DRAW`+complication vs contested `tie→higher realm→defender`. | Core Ch.2/12. | separate `PowerLevelOutcome` vs `ContestedCoreRollOutcome`; `resolveContestedCoreRoll` + `resolvePowerLevelOutcome`. (C14; P3 planned) | **CODE-ALIGNED** (contested P3.1 planned) |
| 21 | **`DICE_AND_ROLL_SPECIFICATION`** updated table vs rulebook + stale line. | `DICE…`. | **C3 fixed**. | **CODE-ALIGNED** |
| 22 | **Shared type drift.** `CharacterCreationStatus` lacks `COMPLETE`; `CharacterCreationState` vs `CharacterDraftState`; `rulesStatus`. | `shared/*`. | **C22** canonical + shared Zod. | **CODE-ALIGNED** |
| 23 | **Socket event names.** code `join-campaign`/`roll:submit` + `chat:*` vs docs `campaign:join`/`roll:request`/`campaign:*`. | `docs/API…`/`COPILOT…`; `index.ts`. | **C23** canonical + aliases + sync. | **CODE-ALIGNED** |
| 24 | **`SESSION_SECRET`.** env has it; **unused**. | `.env.example`;`render.yaml`;`session.ts`. | random 32-byte + SHA-256; retained; note. (C24) | **CODE-ALIGNED** |
| 25 | **Core vs Codex ordering / `Burden`+`Reincarnator`.** | Core; Codex. | Codex governs; re-validate `reincarnator` check. | **NEEDS OWNER** |
| 26 | **Crafting Guide absent.** | Core Ch.14; `docs/reference`. | structure only; **not invented**; flag missing supplement. | **NEEDS OWNER / missing source** |
| 27 | **`COPILOT_INSTRUCTIONS.md` ≡ `Instructions.md`.** duplicate; `COPILOT` says save as COPILOT. | repo root. | **canonical = `COPILOT_INSTRUCTIONS.md`**; `Instructions.md` → alias. (P0.21) | **RESOLVED** |
| 28 | **Body "playtest" vs Core "final".** Body says playtest + Part V changes; numbers flagged. | Core; Body. | Body governs body; **playtest**; apply Part V; `not invented`. | **RESOLVED (book)** + Part-V list |
| 29 | **C18 server-authoritative mechanics.** client-supplied modifiers; `characterId` not cross-checked. | `app.ts`;`index.ts`;`DICE…`. | **C18/P1.17**: server-derived; `not invented`. | **NEEDS OWNER** / planned Phase 1 |

> "**NEEDS OWNER**" items are **not blocked silently**; implementing parts that don't depend on the choice is fine, but the contested rule must not be silently invented. `CODE-ALIGNED` = current code already matches recommended. `RESOLVED` = book authority clear; remaining is a **gap**, not a conflict. `C…` = `CORE_MECHANICS_COMPLETENESS_ROADMAP` correctness id; `P…` = phase.

---

## 4. Body Manual "Changes to Other Books" (playtest) — track

Body Part V lists Core/Codex/Pavilion edits. Not all applied in code yet. **Not invented.** Tracked → Phase 7/P1:
- Core Ch.4 −1 reset + Overflow + body Stamina; Ch.4/7 Martial Art Talent; Ch.6 body stages + lifespan + Eternal; Ch.7 body DCR + hours + Vital; Ch.12 Vital ×1.2/Hollowed ×0.7 + claims; Ch.5 Teiga + `farmer`; Ch.5 Backgrounds (Cultivation Upper/5, Burden Codex, **Metal Lord**, **Martial Family**); Ch.16 PST body + fix stones; Glossary; Codex Battle Maniac + Martial Family + earned physique; Pavilion body manuals + Eternal + format; **Martial Family conflict #5**.
**Body playtest open questions** (overflow, effect grades, Mind Scattering DNs, flat Stamina, high-stage Stamina, dual, Martial Family, Vital numbers, daily bookkeeping) → **NEEDS OWNER**; not invented.

---

## 5. Fiction-first + GM-ruling + house-rule (not "conflicts" but recorded)

- **Fiction-first** claims; technique text can flip element/grant counter/Advantage/weak-point; **recorded rulings**; smallest modifier ~×1.2–1.3/+2–4; consistent; no roll if fiction settles. `CampaignRuling` (P9 planned). 
- **GM veto** contradictory combinations; `UNRESOLVED`; `GM approval`. 
- **`GM_RULING`** / **`HOUSE_RULE`** statuses; not silent. 

---

## 6. Reconciliation workflow

1. New disagreement → add row; cite exact source/chapter; `UNRESOLVED`. 
2. Apply standing authority order; if still unclear → **NEEDS OWNER**; **don't invent**. 
3. Resolution → `RESOLVED` + book cite, or `CODE-ALIGNED`, or `HOUSE_RULE`/`GM_RULING` + owner; `rulesVersion`. 
4. Update `docs/game_rules/*`, code, tests; `CharacterHistory`. 
