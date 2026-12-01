# IMMORTAL CULTIVATION
# Website Project Specification

**Document:** Website Project Specification  
**Version:** 1.0  
**Status:** Initial Product Specification  
**Project:** Immortal Cultivation Online Tabletop Platform

---

# 1. PROJECT PURPOSE

Immortal Cultivation is a tabletop roleplaying game inspired by Chinese cultivation fantasy.

This project aims to create a lightweight web application that allows players and Game Masters to manage characters, campaigns, game activity, and dice rolls.

The website will serve as the central platform for playing Immortal Cultivation online.

The application should be simple enough for a small hobby project to maintain while providing a foundation that can support additional features in the future.

The first release should prioritise reliability, usability, and correct implementation of the tabletop game's rules.

# 2. PROJECT OBJECTIVES

The application must allow users to:

1. Register and manage an account.
2. Create and manage personal characters.
3. Create and manage campaigns.
4. Invite other users to campaigns.
5. Join campaigns through invitations.
6. Assign characters to campaigns.
7. Maintain independent campaign-specific character copies.
8. Create characters through a guided wizard.
9. View and edit character sheets.
10. Communicate through campaign chat.
11. Make and view dice rolls.
12. Make public and private rolls.
13. Track character changes and progression.

The application must be accessible through desktop and mobile browsers.

# 3. TARGET USERS

## 3.1 Players

Players use the application to:

- Manage their personal character library.
- Create characters.
- Join campaigns.
- Assign characters to campaigns.
- Edit their own campaign characters.
- View campaign members and characters.
- Participate in chat.
- Make dice rolls.
- Review campaign activity.

## 3.2 Game Masters

Game Masters manage campaigns.

They can:

- Create campaigns.
- Invite and manage players.
- View all campaign characters.
- Edit campaign characters.
- Manage campaign settings.
- Participate in chat.
- Make public and private rolls.
- View private rolls made by players.
- Manage campaign activity.

A user may be a GM in one campaign and a player in another.

Roles are assigned separately for each campaign.

# 4. USER ACCOUNT SYSTEM

Users must be able to:

- Register.
- Log in.
- Log out.
- View their profile.
- Change basic account information.
- Access their personal dashboard.

Authentication is required for private application features.

Passwords must be securely hashed.

# 5. DASHBOARD

The dashboard is the user's main landing page after login.

It should provide:

- Welcome message.
- Recently accessed campaigns.
- Recent personal characters.
- Campaign invitations, if applicable.
- Quick links to create a campaign.
- Quick links to create a character.
- Recent activity summaries where appropriate.

The dashboard should prioritise the user's most relevant information.

# 6. PERSONAL CHARACTER LIBRARY

Each user has a personal character library.

The library is separate from campaign-specific character records.

Users should be able to:

- Create characters.
- View characters.
- Edit characters.
- Duplicate characters.
- Delete characters.
- Search characters.
- Sort characters.
- View character summaries.
- Assign characters to campaigns.

Character information must be saved persistently.

# 7. CAMPAIGN CHARACTER COPIES

When a personal character is added to a campaign, the application must create a separate copy.

The campaign copy must be independent from the personal original.

Example:

A player has a personal character named Han Wei.

They add Han Wei to Campaign A and Campaign B.

The application creates:

- Han Wei — Personal Library
- Han Wei — Campaign A
- Han Wei — Campaign B

Editing the Campaign A character must not change the personal character or Campaign B character.

Deleting a campaign character must not delete the personal original.

Deleting the personal original must not delete existing campaign copies.

Campaign characters may also be created directly inside a campaign.

# 8. CHARACTER CREATION

Character creation must use a guided wizard.

The provisional sequence is:

1. Identity
2. Background
3. Physique
4. Attributes
5. Talents
6. Cultivation
7. Techniques and Manuals
8. Equipment
9. Review and Validation

The final sequence must be reconciled with the official Cultivator's Codex.

The wizard must support:

- Step navigation.
- Saving incomplete characters.
- Resuming character creation.
- Displaying available options.
- Showing prerequisites.
- Tracking point expenditure.
- Displaying remaining points.
- Applying verified automatic benefits.
- Calculating verified derived values.
- Validating the final character.

All game calculations must be handled by the shared rules layer and validated by the backend.

# 9. CHARACTER SHEETS

Character sheets must display the character's actual game information.

Potential sections include:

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
- Character history.

The exact fields must come from the approved game rules specification.

The character sheet should be easy to read and navigate.

The layout should adapt to desktop and mobile.

# 10. CAMPAIGN MANAGEMENT

Users can create campaigns.

The campaign creator initially becomes the GM.

Campaign information should include:

- Campaign name.
- Description.
- GM.
- Members.
- Creation date.
- Campaign settings.
- Campaign activity.

GMs can:

- Edit campaign details.
- Invite players.
- Revoke invitations.
- Remove members.
- Manage campaign roles.
- View campaign characters.
- Edit campaign characters.
- Configure campaign settings.

# 11. CAMPAIGN INVITATIONS

GMs must be able to generate invitation links or codes.

Invitations must:

- Be difficult to guess.
- Support expiration.
- Support revocation.
- Be validated on the backend.
- Prevent unauthorised access.
- Support configurable use limits where appropriate.

# 12. CAMPAIGN ROLES

Roles are assigned per campaign.

## GM

Can manage campaign settings and members, view all campaign characters, edit all campaign characters, and view private rolls.

## Player

Can view campaign information, edit their own campaign characters, participate in chat, and make rolls.

A player cannot edit another player's character.

# 13. CAMPAIGN CHAT

Each campaign has a shared chat.

Users can:

- Send messages.
- View historical messages.
- See sender names.
- See timestamps.
- Receive messages in real time.

Messages must be persisted in PostgreSQL.

The chat should recover recent activity after a user reconnects.

# 14. DICE ROLL SYSTEM

Each campaign has a shared dice roll interface.

Users can:

- Select a character.
- Choose a roll type.
- Enter a description.
- Choose public or private visibility.
- Submit a roll.
- View the result.

The actual roll mechanics must follow the approved Dice and Roll Specification.

The backend generates and calculates trusted results.

The browser must not submit an authoritative final result.

# 15. PUBLIC AND PRIVATE ROLLS

## Public rolls

Visible to all campaign members.

## Private rolls

Visible only to:

- The user who made the roll.
- The campaign GM.

Private roll data must not be sent to unauthorised clients.

The GM may make private rolls.

Players may make private rolls if the campaign permits them.

# 16. CAMPAIGN ACTIVITY FEED

Chat messages and dice rolls should appear in a combined activity interface.

Provide filters:

- All Activity
- Chat
- Rolls

Activity should include:

- Sender.
- Timestamp.
- Character, where applicable.
- Message or roll result.
- Visibility information where appropriate.

# 17. CHARACTER HISTORY

Important character changes should be recorded.

Potential events include:

- Character creation.
- Character edits.
- Attribute changes.
- Cultivation advancement.
- Technique acquisition.
- Equipment changes.
- Resource changes.

The exact events to track should be determined during rules implementation.

# 18. VISUAL DESIGN

Use a cultivation-fantasy visual identity.

Suggested colours:

- Dark charcoal.
- Ink black.
- Antique gold.
- Muted jade.
- Warm off-white.
- Muted grey.

Use elegant serif headings and readable modern body text.

Decorative elements may include subtle cloud patterns, gold borders, and restrained Chinese-inspired motifs.

Usability must take priority over decoration.

# 19. MAIN NAVIGATION

The main navigation should include:

- Dashboard
- My Characters
- My Campaigns
- Create Campaign
- Join Campaign
- Account Settings

Campaign navigation should include:

- Overview
- Characters
- Chat & Rolls
- Members
- Settings

# 20. RESPONSIVE DESIGN

The application must work on:

- Desktop.
- Tablet.
- Mobile.

Mobile requirements:

- Collapsible navigation.
- Vertical character sheets.
- Usable chat and roll interfaces.
- Responsive cards and tables.
- Appropriate touch targets.

# 21. VERSION 1 SCOPE

The first public release must include:

- Authentication.
- Dashboard.
- Personal character library.
- Character creation wizard.
- Character sheets.
- Campaign creation.
- Campaign invitations.
- Campaign membership.
- Campaign character copies.
- Player and GM permissions.
- Campaign chat.
- Public rolls.
- Private rolls.
- Persistent activity history.
- Responsive layout.
- Render deployment.

Advanced combat, maps, tokens, NPC management, crafting interfaces, and other optional features are outside the initial Version 1 scope.

# 22. ACCEPTANCE CRITERIA

The website is ready for Version 1 when users can:

1. Register and log in.
2. Create and manage personal characters.
3. Create campaigns.
4. Invite other players.
5. Join campaigns.
6. Assign characters to campaigns.
7. Edit their own campaign characters.
8. Have GMs edit campaign characters.
9. Communicate through chat.
10. Make public rolls.
11. Make private rolls.
12. View authorised campaign activity.
13. Use the application on mobile.
14. Reliably retain data after application restarts.

All game calculations must match approved rules specifications.

All important permissions must be enforced by the backend.

All critical functionality must have automated tests.