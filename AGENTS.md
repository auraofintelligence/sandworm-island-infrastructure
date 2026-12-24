# Working on Sandworm

For every AI that works here, big or small. Luke decides. Read this page, then one skill.

**A push to `main` goes live on sandwormsystems.xyz within minutes.** Show Luke pictures and get his OK first.

## Each job

1. `git pull`, so you do not undo another AI's work.
2. Open [WORKLIST.md](WORKLIST.md). Take one line, or the job Luke gave you.
3. Read the matching skill in [.agents/skills](.agents/skills). They are short on purpose.
4. Use the parts in [system/parts.json](system/parts.json). Do not draw a new version of something that exists.
5. Make the change. Look at it at phone and desktop size, then once at 2400 px wide and once at 1080 × 1920. Luke’s own monitor stands on its end. Small previews hide gaps, floating parts and people standing on water.
6. Run `npm test`.
7. For a new page or view, add it to the menu, search, site map and command centre, then click through each one. Tests do not show what is hidden behind a search box.
8. Run `node scripts/page-history.mjs --message "What changed"`, `node scripts/worklist.mjs`, then `npm run check`.

## Always

- **3D first.** Yards, stations and machines are 3D scenes. Flat drawings are only references.
- **Picture first.** On a phone the menus never cover the map. Every map and scene gets switches for names, the key and full screen. Skill: `clear-picture`.
- **Luke's names stay.** Never rename a station, yard or line.
- **It is a simulation to get people talking.** Every station is imagined and nothing is approved. Lines can bend and stations can move, so show what is possible, then keep changing it.
- **It is a proposal.** Say what is a guess, who owns the land and how people can have a say.
- **Design for what works.** Then list the rules that would need a yes or a change, and who decides.
- **Newest design everywhere.** If you improve a part, change the shared file. If you learn a rule, follow [add-or-change-a-part](.agents/skills/add-or-change-a-part/SKILL.md) so every other place gets a to-do.
- **Never edit a test just to make it pass.** Say why the rule changed.

## Settled decisions

- Mallon is centred on the main map.
- Any yard with two or more tunnels launches from a turning deck on a lift. Later, the whole deck could be a machine that cuts straight down.
- Tunnel walls are rings of six segments, 1.5 m long in the main tunnel. Yards cast them, keep them in stacks of three and never stand a whole ring up.
- Every yard uses the working tunnel machine. Every 3D scene uses the shared controls.
- Wall pods are for small bores. 4.5 m tunnels carry containers and large passenger pods.
- Coast stations stay underground. A small lift brings loads up, and a lid shuts over it so the beach and the ramp stay public. Sand drops through the road into a funnel with pumps below it. No pump sits in the tunnel.
- At the Amity boat ramp, the reef barge lands and moors on the old ramp between the rocks. The public ramp stays open. `docs/amity-ramp.md` says what was measured there.
- At Amity, 82 Claytons Road (Anglican Diocese) and Reserve South (public land) are both options. Neither is the base. Reserve South stays inside the area Luke marked, well away from the creek.
- The green shore line runs from Toompany round Amity Point to the ocean side, with caps and pumps. Luke wants a lot of reef, a lot of sand and more pumps there, not fewer. The beach has moved since the 2022 photo, so use the shore in `public/shore-route.js`.
- Flinders HQ runs everything on the Flinders loop. The clearing has no road, so no trucks: everything arrives by tunnel. The Main Beach line is longer and needs a base too. Both lines meet at Dunwich Airport. The clearing and the airport share the best flat ground on the island, so check `docs/island-heights.md` before drawing the HQ.
- Amity through time shows the original maps and the 3D on one slider. Guesses are marked, and unknown spots say "about here". Skill: `old-maps`.
- Before adding anything to a real place, model it as it stands today. The concrete plant, the bus depot and the Amity boat ramp are done. Skill: `site-today`.
- The 4.5 m machine digs every tunnel, Amity included. The 2 m trial there was an early guess, and the sand from the bigger bore is worth having.
- There is no reason to limit how many lines people draw. The number in `public/tunnel-concept.js` only stops a broken file.
