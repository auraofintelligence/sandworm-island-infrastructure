# Working on Sandworm

For every AI that works here, big or small. Luke decides. Read this page, then one skill.

**A push to `main` goes live on sandwormsystems.xyz within minutes.** Show Luke pictures and get his OK first.

## Each job

1. `git pull`, so you do not undo another AI's work.
2. Open [WORKLIST.md](WORKLIST.md). Take one line, or the job Luke gave you.
3. Read the matching skill in [.agents/skills](.agents/skills). They are short on purpose.
4. Use the parts in [system/parts.json](system/parts.json). Do not draw a new version of something that exists.
5. Make the change. Look at it at phone and desktop size.
6. Run `npm test`.
7. Run `node scripts/page-history.mjs --message "What changed"`, `node scripts/worklist.mjs`, then `npm run check`.

## Always

- **3D first.** Yards, stations and machines are 3D scenes. Flat drawings are only references.
- **Luke's names stay.** Never rename a station, yard or line.
- **It is a proposal.** Say what is a guess, who owns the land and how people can have a say.
- **Newest design everywhere.** If you improve a part, change the shared file. If you learn a rule, follow [add-or-change-a-part](.agents/skills/add-or-change-a-part/SKILL.md) so every other place gets a to-do.
- **Never edit a test just to make it pass.** Say why the rule changed.

## Settled decisions

- Mallon is centred on the main map.
- Any yard with two or more tunnels launches from a turning deck on a lift. Later, the whole deck could be a machine that cuts straight down.
- Tunnel walls are rings of six segments, 1.5 m long in the main tunnel. Yards cast them, keep them in stacks of three and never stand a whole ring up.
- Every yard uses the working tunnel machine. Every 3D scene uses the shared controls.
- Wall pods are for small bores. 4.5 m tunnels carry containers and large passenger pods.
- At Amity, 82 Claytons Road (Anglican Diocese) and Reserve South (public land) are both options. Neither is the base. Reserve South stays inside the area Luke marked, well away from the creek.
