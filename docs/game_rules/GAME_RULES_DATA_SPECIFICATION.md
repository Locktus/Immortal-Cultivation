# IMMORTAL CULTIVATION
# Game Rules Data Specification

**Document:** Game Rules Data Specification  
**Version:** 1.0  
**Status:** Framework - Requires Rules Verification; **`CONFLICT_REGISTER.md` records source conflicts; nothing invented**  
**Purpose:** Define how tabletop mechanics are represented in software.

---

# 1. PURPOSE

This document defines the structure and principles for implementing Immortal Cultivation game mechanics in the website.

It is intended to prevent game rules from becoming scattered throughout frontend components and backend route handlers.

All game calculations must be implemented in a centralised, testable rules layer.

The application must use the official game documents as its source of truth.

**This document does not invent or establish missing game rules.**

Any formula, value, prerequisite, or interaction not yet verified must be marked as unresolved.

# 2. AUTHORITATIVE GAME DOCUMENTS

The application must recognise the following documents:

1. Immortal Cultivation Core Rulebook.
2. Cultivator's Codex.
3. The Pavilion.
4. Body Cultivator Manual.

## 2.1 Document authority

### Core Rulebook

Primary source for general game mechanics.

### Cultivator's Codex

Source for character creation, backgrounds, attributes, talents, physiques, and other character options, subject to the Core Rulebook.

### The Pavilion

Source for techniques, martial arts, spells, manuals, and other catalogue content.

### Body Cultivator Manual

Governs body cultivation when its rules conflict with the Core Rulebook's body cultivation rules.

## 2.2 Conflict handling

When two documents disagree:

1. Identify the conflicting passages.
2. Identify which document has authority.
3. Apply established document precedence.
4. Record the decision.
5. Ask the project owner when authority is unclear.

Never silently choose one rule.

# 3. RULES ENGINE PRINCIPLES

The rules engine must:

- Be separate from the UI.
- Use TypeScript.
- Have clear input and output types.
- Use validated data.
- Have automated tests.
- Avoid hidden dependencies.
- Avoid hardcoded values scattered across components.
- Support future rules updates.
- Provide predictable results for identical inputs where randomness is not involved.

The backend is authoritative for all important calculations.

# 4. SUGGESTED RULES STRUCTURE

```text
shared/rules/
│
├── core/
│   ├── types.ts
│   ├── constants.ts
│   └── rule-version.ts
│
├── character/
│   ├── character-schema.ts
│   ├── character-validation.ts
│   └── character-calculations.ts
│
├── attributes/
├── talents/
├── backgrounds/
├── physiques/
├── cultivation/
├── techniques/
├── manuals/
├── equipment/
├── body-cultivation/
├── dice/
└── index.ts
```

Adjust the structure as needed, but keep mechanics organised by domain.

# 5. RULE DATA FORMAT

Where practical, use structured data definitions.

Example of a generic option:

```ts
interface RuleOption {
  id: string;
  name: string;
  description: string;
  sourceDocument: string;
  sourceSection?: string;
  rulesVersion: string;
}
```

This is an application data structure, not a game rule.

Game options should include source references where practical.

# 6. CHARACTER DATA

Create a versioned character schema.

The schema should be capable of representing:

- Identity.
- Background.
- Physique.
- Attributes.
- Talents.
- Cultivation.
- Techniques.
- Manuals.
- Equipment.
- Resources.
- Other verified character information.

Do not assume every field is mandatory.

Use optional fields where the game rules allow them.

Do not create permanent character fields for mechanics that have not been verified.

# 7. ATTRIBUTES

Document every attribute used by the game.

For each attribute, record:

| Field | Description |
|---|---|
| ID | Stable software identifier |
| Name | Official attribute name |
| Description | Official meaning |
| Initial value | Verified starting value |
| Modification rules | How it changes |
| Derived values | Any values calculated from it |
| Restrictions | Applicable limits |
| Source | Rulebook reference |

Do not implement an attribute formula until its exact rule is verified.

# 8. TALENTS

Talents must be represented as structured options.

For each Talent, record:

- ID.
- Name.
- Description.
- Rank or grade, if applicable.
- Cost, if applicable.
- Prerequisites.
- Benefits.
- Restrictions.
- Relevant calculations.
- Source document.
- Source section.

Do not assume that all Talents work in the same way.

# 9. BACKGROUNDS

Background options must be represented as structured definitions.

Each Background should define:

- ID.
- Name.
- Description.
- Character creation cost, where applicable.
- Benefits.
- Starting equipment, if applicable.
- Starting resources, if applicable.
- Restrictions.
- Prerequisites.
- Source reference.

The exact values must be verified against the Cultivator's Codex.

# 10. PHYSIQUES

Physiques should be represented as structured definitions.

Each definition should include:

- ID.
- Name.
- Description.
- Cost.
- Benefits.
- Restrictions.
- Prerequisites.
- Effects on character calculations.
- Source reference.

Do not infer missing effects.

# 11. CULTIVATION

Cultivation must be represented in a way that supports different cultivation paths.

The software must not assume that every character follows the same path.

Represent cultivation information using structured data that can accommodate:

- Cultivation path.
- Current stage.
- Current minor rank.
- Progression resources.
- Techniques or manuals.
- Unlock conditions.
- Verified derived effects.

The exact stage names, values, and progression requirements must be taken from the relevant rulebooks.

# 12. BODY CULTIVATION

Body cultivation must have a dedicated rules module.

The Body Cultivator Manual governs where it conflicts with the Core Rulebook.

The software must distinguish between Spirit Energy and Vital Energy where the rules require it.

Body cultivation calculations must be independently tested.

Do not automatically apply body cultivation benefits to characters who possess a body cultivation manual but do not actually practice body cultivation.

Do not assume that possessing a manual means the character is practising its associated path.

# 13. TECHNIQUES AND MANUALS

Techniques and manuals should be represented separately where their functions differ.

Each definition should include:

- ID.
- Name.
- Category.
- Description.
- Rank or grade.
- Requirements.
- Costs.
- Effects.
- Applicable cultivation path.
- Source reference.

A character's possession of a manual must not automatically mean that they have learned or practised its contents.

Track possession, learning, and practice separately where the rules require it.

# 14. EQUIPMENT AND RESOURCES

Represent equipment and resources using structured data.

Potential categories include:

- Weapons.
- Armour.
- Consumables.
- Manuals.
- Materials.
- Currency.
- Cultivation resources.

Only implement categories and calculations supported by the official rules.

# 15. DERIVED VALUES

All derived values must be calculated through centralised functions.

Example structure:

```ts
interface CharacterCalculationResult {
  values: Record<string, number>;
  warnings: string[];
  errors: string[];
}
```

The actual fields and calculations must be defined by the approved game rules.

Do not duplicate calculations in React components.

The backend must independently validate calculated values.

# 16. RULE VALIDATION

Create validation functions for:

- Character creation.
- Attribute expenditure.
- Talent selection.
- Background selection.
- Physique selection.
- Cultivation options.
- Technique requirements.
- Equipment restrictions.
- Progression.
- Other relevant mechanics.

Validation should return structured errors.

Example:

```ts
interface RuleValidationResult {
  valid: boolean;
  errors: {
    code: string;
    message: string;
    field?: string;
  }[];
  warnings: {
    code: string;
    message: string;
  }[];
}
```

# 17. RULE VERSIONING

Every rules data package should have a version identifier.

Characters should record the rules version used during creation where practical.

Rules updates must not silently alter existing character records.

If recalculation is required, it should be an explicit operation.

# 18. SOURCE TRACEABILITY

For every implemented game mechanic, maintain a source record.

Suggested format:

| Mechanic | Source document | Section/page | Verified |
|---|---|---|---|
| Attribute starting values | To be completed | To be completed | No |
| Character point costs | To be completed | To be completed | No |
| Talent prerequisites | To be completed | To be completed | No |
| Cultivation progression | To be completed | To be completed | No |
| Core Roll formula | Core Rulebook | To be verified | No |
| Body cultivation rules | Body Cultivator Manual | To be verified | No |

Do not mark a mechanic as verified without checking the source.

# 19. TESTING REQUIREMENTS

Every calculation should have unit tests.

Tests should cover:

- Normal cases.
- Minimum values.
- Maximum values.
- Invalid inputs.
- Prerequisite failures.
- Boundary conditions.
- Conflicting or missing data.
- Rules version behaviour.

Where possible, create reference examples from approved rulebook examples.

# 20. IMPLEMENTATION STATUS

Use the following status labels:

- NOT REVIEWED
- SOURCE IDENTIFIED
- RULE EXTRACTED
- RULE VERIFIED
- IMPLEMENTED
- TESTED
- APPROVED
- UNRESOLVED (Phase 0 C-p0.21; conflicting/unclear; flag; not invented)
- GM RULING
- HOUSE RULE
- PLACEHOLDER (clearly marked; cannot be mistaken for official)
- PENDING RULE APPROVAL

A rule is not ready for production merely because it has been implemented.

Source conflicts are recorded in `CONFLICT_REGISTER.md`. `rulesStatus` in code uses `NOT_REVIEWED` / `SOURCE_IDENTIFIED` / `RULE_EXTRACTED` (shared `CharacterRulesStatus`); `PENDING_RULE_APPROVAL` + `COMPLETE` for creation `status`.

# 21. FINAL REQUIREMENT

The purpose of the rules engine is to implement Immortal Cultivation accurately.

Do not simplify mechanics in a way that changes their meaning.

Do not invent missing mechanics.

Do not use assumptions as official rules.

When information is incomplete, document the gap and request clarification.