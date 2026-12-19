# Warfare

A turn-based war strategy platform that runs in a web browser, on a phone or a computer. One set of rules, many wars: each war ("scenario") is a data file with its own map, sides and generals.

Play it at https://tmhon6.github.io/warfare/. It is listed on the games start page at https://tmhon6.github.io/games/.

## Wars so far

- **Three Kingdoms** (China, AD 219): Wei, Shu and Wu. Names can be shown in Korean (the default), Chinese or Japanese spelling.

## How it is built

- `index.html`: the page and its look.
- `engine/core.js`: the rules (income, raising troops, marching, battles, generals, the computer's kingdoms). No drawing.
- `engine/ui.js`: the screens, the map and touch controls.
- `scenarios/`: one file per war.

There is no build step. The files are served as they are by GitHub Pages.

## Adding a war

Copy `scenarios/three-kingdoms.js`, change the data, and add a `<script>` line for it in `index.html`. A scenario lists its sides (`factions`), `provinces` (place on the map, owner, troops, income, terrain), the roads between them (`links`), `generals`, and the coastline and rivers to draw (`decor`). A name is a plain string, or one spelling per language with `langs` saying which spellings there are.

© 2026 TM Hong. All rights reserved. Free to play for personal use.
