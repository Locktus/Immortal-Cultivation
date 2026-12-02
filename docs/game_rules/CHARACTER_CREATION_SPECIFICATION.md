# IMMORTAL CULTIVATION
# Character Creation Specification

**Document:** Character Creation Specification  
**Version:** 1.0  
**Status:** Framework — Requires Cultivator's Codex Verification; app behavior not unverified mechanics; `UNRESOLVED`; **`CONFLICT_REGISTER.md`**; Codex governs; `PENDING_RULE_APPROVAL`; `COMPLETE`

---

# 1. PURPOSE

This document defines the technical and user experience requirements for character creation.

The character creation system must guide a user through creating a valid Immortal Cultivation character.

The actual character creation rules must come from the official game documents.

This document defines the application behaviour, not unverified game mechanics.

# 2. DESIGN PRINCIPLES

The wizard should:

- Be easy to understand.
- Present one logical stage at a time.
- Display relevant choices.
- Explain prerequisites.
- Track available points.
- Show remaining points.
- Save progress.
- Allow users to return to earlier steps.
- Validate the final character.
- Prevent invalid character submissions.

# 3. SOURCE DOCUMENTS

Use:

- Immortal Cultivation Core Rulebook.
- Cultivator's Codex.
- The Pavilion, where relevant.
- Body Cultivator Manual, where relevant.

Resolve conflicts according to the established document authority.

# 4. PROVISIONAL CREATION FLOW

The initial proposed sequence is:

1. Identity.
2. Background.
3. Physique.
4. Attributes.
5. Talents.
6. Cultivation.
7. Techniques and Manuals.
8. Equipment.
9. Review.

The actual sequence must be reconciled with the official character creation rules.

Some choices may affect earlier or later stages.

The wizard must support dependencies rather than assuming every step is independent.

# 5. WIZARD NAVIGATION

Display:

- Current step.
- Completed steps.
- Incomplete steps.
- Validation warnings.
- Remaining point budgets where applicable.

Users should be able to navigate between steps.

When an earlier choice changes, dependent choices must be revalidated.

Do not silently discard user selections.

Explain when a choice becomes invalid because of an earlier change.

# 6. IDENTITY

The identity step should collect the character's basic identity information.

Potential fields:

- Character name.
- Age.
- Gender, if relevant to the game's character sheet.
- Description.
- Appearance.
- Other identity fields required by the rules.

Do not make optional roleplaying details mandatory unless the rules require them.

# 7. BACKGROUND

Display available Background options.

For each option, show:

- Name.
- Description.
- Cost, if applicable.
- Benefits.
- Prerequisites.
- Restrictions.

All costs and benefits must be verified.

# 8. PHYSIQUE

Display available Physique options.

Show:

- Name.
- Description.
- Cost.
- Effects.
- Prerequisites.
- Restrictions.

The system must update dependent character calculations where appropriate.

# 9. ATTRIBUTES

Display all verified attributes.

Allow users to allocate points according to the official rules.

Show:

- Current value.
- Available allocation.
- Cost of increasing the value.
- Remaining points.
- Applicable limits.

The backend must validate the allocation.

Do not rely on frontend calculations alone.

# 10. TALENTS

Display available Talents.

Show:

- Name.
- Description.
- Rank or grade.
- Cost.
- Prerequisites.
- Benefits.
- Restrictions.

Track point expenditure where required.

Prevent selections that violate verified prerequisites.

# 11. CULTIVATION

Display available cultivation options.

The system must support different cultivation paths.

Do not assume that every character follows the same path.

Possessing a cultivation manual does not automatically mean the character practises its associated cultivation method.

The character's actual cultivation path and manual possession must be represented separately where appropriate.

# 12. TECHNIQUES AND MANUALS

Display available techniques and manuals.

For each option, show:

- Name.
- Description.
- Category.
- Rank.
- Requirements.
- Cost.
- Effects.

Distinguish between:

- Possessing a manual.
- Learning a technique.
- Practising a cultivation method.

These states must not be treated as interchangeable.

# 13. EQUIPMENT

Display equipment options supported by the official rules.

Show:

- Name.
- Description.
- Cost.
- Requirements.
- Relevant effects.

Only implement verified equipment rules.

# 14. REVIEW

The final review page should display:

- Identity.
- Background.
- Physique.
- Attributes.
- Talents.
- Cultivation.
- Techniques.
- Manuals.
- Equipment.
- Derived values.

Show any validation errors.

Allow the user to return to the relevant step to correct problems.

# 15. CHARACTER VALIDATION

Validation must occur on the backend.

Validate:

- Required fields.
- Point budgets.
- Attribute limits.
- Background restrictions.
- Physique requirements.
- Talent prerequisites.
- Cultivation requirements.
- Technique requirements.
- Equipment restrictions.
- Other official character creation requirements.

Return structured validation errors.

# 16. SAVE AND RESUME

Users must be able to save incomplete character creation.

Store the current progress and character data.

When a user returns, restore the previous state.

Incomplete characters should not be treated as completed characters.

# 17. DEPENDENCY MANAGEMENT

Some character choices may affect other choices.

The wizard should use a dependency-aware model.

Example:

```mermaid
flowchart TD
    A[Select Background]
    B[Apply Background Benefits]
    C[Recalculate Available Choices]
    D[Select Physique]
    E[Validate Prerequisites]
    F[Allocate Attributes]
    G[Validate Character]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
```

This diagram is illustrative.

Actual dependencies must come from the game rules.

# 18. CHARACTER DATA

Use a versioned character schema.

The wizard should save structured character data.

Do not save arbitrary UI state as the final character record.

Keep temporary wizard state separate from the completed character representation where practical.

# 19. TESTING

Test:

- Wizard navigation.
- Save and resume.
- Point tracking.
- Prerequisites.
- Automatic benefits.
- Dependent calculations.
- Invalid selections.
- Backend validation.
- Final character creation.
- Changes to earlier choices.

Use approved character creation examples as reference tests.

# 20. COMPLETION CRITERIA

The character creation system is complete when:

- All required steps are implemented.
- The wizard can be saved and resumed.
- All options come from verified rules data.
- Point allocation works correctly.
- Prerequisites are enforced.
- Derived values are correct.
- Backend validation works.
- Invalid characters cannot be submitted as complete.
- Tests pass.
- The project owner has approved the implementation.