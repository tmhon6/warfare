# Warfare

A turn-based war strategy platform that runs in a web browser, on a phone or a computer. One set of rules, many wars: each war ("scenario") is a data file with its own map, sides and generals.

Play it at https://tmhon6.github.io/warfare/. It is listed on the games start page at https://tmhon6.github.io/games/.

## Wars so far

- **Three Kingdoms** (China): Wei, Shu and Wu, starting in AD 208 (before Red Cliffs), 219 (the realm in three) or 228 (the northern expeditions), with 49 historical figures and 21 dated events. The game text is in Korean (the default) or English. Names can be shown six ways: Korean, Chinese or Japanese, each in its own script or in roman letters.

## What the rules cover

- **War:** each season provinces pay gold; gold raises troops; armies march along roads and fight, with terrain, capitals and generals counting.
- **Battles:** an attack by or on the player is fought over up to three rounds of tactics (charge, hold, flank, fire). Generals have skills, can duel, and grow with victories.
- **Stratagems and goals:** a hand of stratagem cards, one more each season; goals with deadlines for each start and kingdom; a final score.
- **Gold instead of swords:** bribe an enemy general within reach (his loyalty decides the odds; some cannot be bought), pay a local lord to join, buy a truce, ransom a captured general.
- **Pacts:** truces and alliances last a set number of seasons. Breaking one costs trust for a while. Smaller kingdoms ally against a giant.
- **History:** a scenario can give several starting years, people who arrive and die on their dates with heirs who succeed them, and dated events. When an event is the player's to decide, the first option is what really happened; computer kingdoms follow history.

## How it is built

- `index.html`: the page and its look.
- `engine/core.js`: the rules (income, raising troops, marching, battles, generals, the computer's kingdoms). No drawing.
- `engine/ui.js`: the screens, the flat map and touch controls, and all the words in Korean and English.
- `engine/map3d.js`: the war-table map (parchment map, pagoda pieces, troop counters) and its animations (marching stacks, battles). It uses three.js, kept in `lib/`.
- `scenarios/`: one file per war.

The screens follow Hollow Island's style (dusk palette, lamp gold, Cinzel and Alegreya Sans with Noto Serif KR and Noto Sans KR from Google Fonts). The map is a war table: an ink-and-wash map on parchment drawn with vector strokes, lacquered pagoda pieces, and troop counters stacked beside them.

There is no build step. The files are served as they are by GitHub Pages, from the `main` branch.

## Adding a war

Copy `scenarios/three-kingdoms.js`, change the data, and add a `<script>` line for it in `index.html`. A scenario lists its sides (`factions`, each with its line of rulers), `provinces` (place on the map, owner, troops, income, terrain), the roads between them (`links`), `generals` (with loyalty and the years they arrive and die), optional `starts` and `events`, and the coastline and rivers to draw (`decor`). A name is a plain string, or one spelling per choice in `langs`. Other text is a plain string, or `{ en, ko }`.

© 2026 TM Hong. All rights reserved. Free to play for personal use.
