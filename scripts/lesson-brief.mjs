#!/usr/bin/env node
// Prints the writing brief for one lesson: node scripts/lesson-brief.mjs 37
import { allBriefs, briefFor } from './lib/briefs.mjs';
import { lessonId, tierOf, worldOf } from './lib/rules.mjs';

const n = Number(process.argv[2]);
const brief = briefFor(n);
if (!brief) { console.error(`No brief for lesson "${process.argv[2]}".`); process.exit(1); }
const near = [n - 2, n - 1, n + 1, n + 2].map((i) => allBriefs().get(i)).filter(Boolean);
const bullets = (items) => items.map((i) => `  - ${i}`).join('\n');
console.log(`LESSON ${n}: ${brief.title}
file: src/data/lessons/${lessonId(n)}.json   id: ${lessonId(n)}   world: ${worldOf(n)}

SKILL  ${brief.skill}

THE PLAYER MUST LEARN
${bullets(brief.teach)}

BUILD
${bullets(brief.build)}
${brief.duel ? `\nDUEL (use exactly this in one "duel" step)\n  ${JSON.stringify(brief.duel)}\n` : ''}
COMEDIC ANGLE  ${brief.angle}
${brief.guest ? `GUEST  ${brief.guest}\n` : ''}
BOSS (copy name, title, tier, look${brief.boss.trait ? ', trait' : ''} exactly)
  ${JSON.stringify({ name: brief.boss.name, title: brief.boss.title, tier: tierOf(n), look: brief.boss.look, ...(brief.boss.trait ? { trait: brief.boss.trait } : {}) })}
  obsession: ${brief.boss.obsession}${brief.boss.secondPhase ? `\n  second phase: ${brief.boss.secondPhase}` : ''}

NEIGHBOURS (their topics are not yours)
${bullets(near.map((b) => `${b.number}: ${b.skill}`))}`);
