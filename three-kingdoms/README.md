# Three Kingdoms · v36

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
- Campaign saves and story bookmarks use browser storage. A fresh browser profile starts a separate game. Mini-games are in the main menu.

## Code map

All paths below are relative to `dist/`.

- `engine/core.js` and `scenarios/three-kingdoms.js` implement the campaign rules, cities, officers and starting positions.
- `engine/chronicle.js` contains 47 selected events and the map camera. `engine/historyPlay.js` runs historical orders and player choices on isolated two-position encounters using the campaign rules. Historical outcomes follow the timeline. Troops, paths and tactics are reconstructions.
- `engine/novel.js` handles playback, timeline navigation and battle entry. `engine/reader.js` and `engine/readingScenes.js` cover the book.
- `engine/ui.js`, `engine/navigation.js` and `engine/navigation.css` cover the title, menus and profiles.
- `gallery.html`, `engine/museum.js`, `engine/museum.css` and `engine/exhibit.js` cover the museum and art credits.
- `art/`, `photos/`, `media/`, `lib/` and `engine/bookText.js` contain large assets, third-party code or text data.

Run `node three-kingdoms/test-story.cjs` with Node 18 or later for the timeline, character, outcome and alternate-order checks. Check touch targets, text wrapping and camera movement in a browser as well.
