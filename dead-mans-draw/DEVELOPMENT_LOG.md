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

**The team.** The lead wrote the foundation (contracts, simulation, skeleton, pen, stage, content catalogue); eight specialists then worked in parallel on their own paths. Twenty minutes of that used up one of the plan's five-hour allowances (about a fifth of a week), and everybody stopped in the middle of something. Nothing was lost. Since then: three or four at a time, most visible work first, large steps, frequent commits.

**Bugs found and fixed on the way**
- Pausing, or a call coming in, while the gun was up counted as letting go: it fired and spent the bullet. The simulation has `cancel()` for a lost touch now.
- The muzzle sat 5 units below the fist instead of above it.
- The Widow's darkness ended at the signal, the one moment it was meant for.
- A trick shooter aiming at a hat or a gun that was not there would have hit the chest (being fixed by combat).

**Order of the second round**
1. Characters, places, systems, interface: together they make the main loop playable and good to look at.
2. Enemies (brains, names, bosses, legends), animation (acting, deaths, finishing shots), sound (guns are there; impacts, places, music and the player are not).
3. Combat again: painted revolvers and holster, sights and iron, shooting gallery, quick-draw drill, balance.
4. QA on the integrated game, then the first build for a phone.

**Budget (owner's decision, 30 December).** The whole weekly allowance may be used, but the game has to be finished inside it (resets 2 January, 08:00 UTC). At 23:22 UTC it stood at 72 %. Rules:
- At 90 % no new features start: only joining, fixing, testing and the phone build. That last tenth is reserved.
- Agents run to the end of their list in one go; waking a stopped one costs about 3 % of a five-hour allowance before it does anything.
- No status rounds. An agent reports once, when finished, or when truly blocked.
- The lead does the QA work with the existing touch and WebKit tests instead of briefing a tenth agent from nothing.
- Cut variants before quality: one painted time of day per place comes first, more only if they are nearly free.

**A home of its own (31 December).** The owner made the public repository `joshuafenn1029-lab/dead-mans-draw` and asked for pushes straight to its `main`. It holds the game with its whole history. Until the first version is finished the work goes on in the `dead-mans-draw/` folder of `obsidian-mcp` (the agents know that path) and is carried over:
`git subtree split --prefix=dead-mans-draw -b dmd-split`, then in the clone `git fetch <obsidian-mcp> dmd-split && git merge FETCH_HEAD && git push`. After the first version, work only in the new repository.

**First version finished (31 December).** All nine phases have been through once; the game is live at https://joshuafenn1029-lab.github.io/dead-mans-draw/.
- Built: the duel, 193 wearable things, 21 revolvers, 14 archetypes, 9 bosses, 12 legends, 9 places in 23 lights, 9 modes, the Bounty Board, training, contracts, milestones, sound, seven pieces of music, ten finishing shots.
- Tested: 195 unit tests; duels by emulated touch, upright and sideways; the newcomer's whole path; every button that changes a save; 18 duels in a row through the real flow with 9 bosses, memory steady at 100 MB; starting with no connection; WebKit.
- Not tested: any real phone, frame rate on one, and the sound by ear.
- Next: `UPDATE_1.md`, after the reset on 2 January, starting with whatever the owner found while playing. From then on work in the game's own repository.
