# Three Kingdoms · v51

The current game for review is in this directory. The original game at the repository root is a separate, older prototype.

## Play locally

From the repository root, run the following command with Python 3.9 or later.

```sh
python3 three-kingdoms/run.py
```

Open [the title screen](http://127.0.0.1:8000/). No build step, dependency installation, or account is required. The four large movies are now stored whole under `dist/`, so the game also plays from GitHub Pages at https://tmhon6.github.io/warfare/three-kingdoms/dist/. The launcher checks all game files against `manifest.json`, and can still rebuild a missing movie from the parts under `video-parts/`. To verify the snapshot without starting a server, use `python3 three-kingdoms/run.py --check`. After editing the code, serve `three-kingdoms/dist` with an ordinary static server.

## Review paths

- [Story, Chapter 5](http://127.0.0.1:8000/?story=5) follows the campaign timeline. Try Next and Previous during a pan, switch between Focus and Full map, then open a portrait. Take command plays a single encounter with alternate tactics. Return to history restores the historical path.
- [Museum](http://127.0.0.1:8000/gallery.html) starts with the three photo and ink pairs. Check Photo only and Compare in portrait and landscape. [Opera art](http://127.0.0.1:8000/gallery.html#opera) links to stage references. [Game art](http://127.0.0.1:8000/gallery.html#art) has captions and a complete museum print.
- Campaign saves and story bookmarks use browser storage. A fresh browser profile starts a separate game. Use the menu to resume the most recent unfinished alternate campaign.

## Playing v51

- In Grand Campaign choose a city, then an enemy neighbor and **Lead on field**. Try Wei in 208 and march from Jiangling to Jiangxia. The tracking camera follows a charge, cuts to the two riders at a spear lock, then follows the armies. Options includes **Reduce motion**.
- Wait for the cue. Block a sweep, dodge a heavy blow, and block both strikes of a double attack. Thrust after contact. While the spears are locked, thrust when the marker enters the gold band. On a keyboard, use J, K and Space for thrust, block and dodge.
- A shield wall blunts the wedge and cuts incoming arrow losses. Wide wings surround a wall. A wedge splits wide wings but takes more damage from arrows. Pick your opening formation before advancing. You can change it once per round. Enemy commanders adapt to previous orders.
- Tap the grain counter to see reserves and isolated cities. Every autumn brings 3 grain plus 1 for every three cities connected to the capital, rounded up. Other seasons add 1. The store holds 30. An attack consumes 1 per 5,000 troops rounded up, plus 1 for an isolated start. With no supplies, attack strength drops 20%. Friendly transfers are free. These figures are game rules.
- In **Story mode**, try Chapter 95. Choose **Take command** and scout one round. After the battle **Continue history** preserves the historical path. **Rewrite history** starts or resumes a separate Grand Campaign for that event and outcome. Off-map battlefields use a nearby campaign city, such as Tianshui for Jieting. The alternate positions and forces are playable reconstructions.

## Code map

All paths below are relative to `dist/`.

- `engine/core.js` and `scenarios/three-kingdoms.js` implement the campaign rules, cities, officers and starting positions.
- `engine/chronicle.js` contains 47 selected events and the map camera. `engine/historyPlay.js` runs historical orders and player choices on isolated two-position encounters using the campaign rules. Historical outcomes follow the timeline. Troops, paths and tactics are reconstructions.
- `engine/novel.js` handles playback, timeline navigation and battle entry. `engine/reader.js` and `engine/readingScenes.js` cover the book.
- `engine/ui.js`, `engine/navigation.js` and `engine/navigation.css` cover the title, menus and profiles.
- `gallery.html`, `engine/museum.js`, `engine/museum.css` and `engine/exhibit.js` cover the museum and art credits.
- `art/`, `photos/`, `media/`, `lib/` and `engine/bookText.js` contain large assets, third-party code or text data.

Run `node three-kingdoms/test-story.cjs` with Node 18 or later for the timeline, character, outcome and alternate-order checks. Run `node three-kingdoms/test-campaign.cjs` to simulate timed and random input, supplies, defense, formation choices and saved alternate campaigns. Check touch targets, text wrapping and camera movement in a browser as well.

## Changes since v36

- **v37, battles.** Lead on field is a whole battle: the duel opens it and its winner's army fights 25% stronger (`duelHeart` in `engine/core.js`), then the armies meet, and the result itself takes or holds the city (`finishField`). Battles the player defends follow the same order. Resolve on map still rolls the map odds.
- **v38, menu.** One menu in three parts (Play, Story, Library) in `menu()` in `engine/ui.js`. Help holds the rules only. Settings holds language, names, full screen and sound.
- **v39, Listen.** The narrator keeps one voice. Korean and Japanese names are respelled for it sound by sound (`W.spokenName` in `engine/reader.js`).
- **v40, campaign pace.** The grand campaign is won at 24 of 35 cities (`grandShare`), and the player may take two cities per season (`conquests`). Computer kingdoms still take one.
- **v41.** Campaign duels are first to five (`hot` in `engine/arena.js`): the rival speeds up with every point and block, strikes twice in a row, turns counters once you lead, and a block is a timed parry after the opening exchanges. The duel bonus is 5% per point of margin, 25% at most (`W.duelEdge`). Fleet support shows the crossing on the map (`engine/navy.js`). In Korean, kingdoms and their emblems are written 위, 촉, 오 (`W.kingdomName`, `W.emblem`), and names follow the language unless a style was chosen. The reader has a 中 / ENG key.
- **v42, campaign stakes.** Troops the player raises, gathers or marches rest for the season, as a computer kingdom's always have (`restAfterMove`, `G.rests`). A rival that holds 19 cities wins the grand campaign (`rivalShare`), and the legend chips show each kingdom's count. At the supply cap the player can hire mercenaries at double price, up to half as many again (`G.hire`, `hireCost`). Korean kingdom names carry their Hanja again, 위(魏); the short form and the emblem stay Korean.
- **v45, review fixes.** On a plain visit the five large picture files in `art/` load after the title is up (`W.loadArt`, `W.whenArt` in `index.html`; the click gate is `waitForArt` in `engine/ui.js`); a direct scene link and `board.html` still load them first. Rival generals fight in one of four manners (`manner` in `engine/arena.js`). The army screen shows the odds of each enemy formation. Story mode's Take command draws the enemy's orders afresh and gives only a partial scout report (`mode.vary` in `engine/historyPlay.js`). Mini-games list the bridge run and the convoy; River battle is harder. Listen reads on into the next chapter. Setup offers a recommended first game.
- **v48.** The tales open their chapters in the novel (`W.talesFor` in `engine/tales.js`, `paintTale` in `engine/reader.js`); the mini-games, story battles and the tales list are off the menu. Every scene in the novel has a 'Why it matters' line (`why` in `engine/readingScenes.js`). Stratagems list their valid cities and effects on the card (`cards()` in `engine/ui.js`). Army rounds get a scout call at half time (`tell` in `engine/combat.js`). Full screen is one bare icon everywhere.
- **v49.** A 228 campaign opens with the Tianshui film before the board, and leading the fight for Tianshui plays it once (`interlude` in `engine/ui.js`). The main menu's entries are boxed and centred like the title's buttons; 'Story battles & films' and 'Films' are back in it.
- **v50.** Every campaign opens on a title card (year and name over an ink plate, black bars, fades). The 228 start runs on into the Tianshui film; the first battle led in a 228 campaign plays the Jieting film; any other campaign sees the Tianshui film before leading a battle there. The menu no longer links to the story-battle hub or the Changban role play, the Films room lists only the two chapter films, and every menu sheet and choice list uses the title screen's boxed, centred buttons.
- **v51.** New live shot framing and ink lighting, timed counters, formation effects, a chance to lead a defense each season, campaign grain, and save slots for alternate story outcomes. Existing Grand Campaign saves get starting grain on load.
- The four movies are stored whole under `dist/`. After editing files, bump the `?vNN` stamps in the pages and refresh `manifest.json`, or `run.py --check` reports a difference.
