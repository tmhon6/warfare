# Warfare

A turn-based war strategy platform that runs in a web browser, on a phone or a computer. One set of rules, many wars: each war ("scenario") is a data file with its own map, sides and generals.

Play it at https://tmhon6.github.io/warfare/. It is listed on the games start page at https://tmhon6.github.io/games/.

## Wars so far

- **Three Kingdoms** (China, AD 219): Wei, Shu and Wu. The game text is in Korean (the default) or English. Names can be shown six ways: Korean, Chinese or Japanese, each in its own script or in roman letters.

## How it is built

- `index.html`: the page and its look.
- `engine/core.js`: the rules (income, raising troops, marching, battles, generals, the computer's kingdoms). No drawing.
- `engine/ui.js`: the screens, the flat map and touch controls, and all the words in Korean and English.
- `engine/map3d.js`: the 3D map (painted land, forests, a walled town and its soldiers for each province) and its animations (marching squads, battles, flags, clouds). It uses three.js, kept in `lib/`.
- `scenarios/`: one file per war.

The look follows Hollow Island: a dusk palette with lamp gold, Cinzel and Alegreya Sans (with Noto Serif KR and Noto Sans KR for Korean) loaded from Google Fonts, soft shadows and rim light.

There is no build step. The files are served as they are by GitHub Pages, from the `main` branch.

## Adding a war

Copy `scenarios/three-kingdoms.js`, change the data, and add a `<script>` line for it in `index.html`. A scenario lists its sides (`factions`), `provinces` (place on the map, owner, troops, income, terrain), the roads between them (`links`), `generals`, and the coastline and rivers to draw (`decor`). A name is a plain string, or one spelling per choice in `langs`. Other text is a plain string, or `{ en, ko }`.

© 2026 TM Hong. All rights reserved. Free to play for personal use.
