# Development log

## Session 1

**Investigation.** Found Chess Quest on the branch `claude/lucid-ride-anqvvs` of this repository: read it, its build session's outcome and its deployment. Findings and what we took from them are in `ARCHITECTURE.md`, section 1.

**Decisions**
- PixiJS for the game, Preact for the screens, no Expo. Reasons in `ARCHITECTURE.md`.
- One thumb gesture for the whole exchange: hold, pull, aim, let go. A separate trigger is a setting.
- Hit shapes come from the animated skeleton, so what you see is what you hit.
- The game turns itself when the phone is upright, because iOS ignores the manifest's orientation and many people play with rotation locked.
- Head and chest kill, everything else changes the fight. Making an outlaw yield pays more than killing him.
- "Dead man's draw": both mortally hit in one exchange. It gives the title a meaning.
