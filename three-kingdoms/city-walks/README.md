# City walks · Xiangyang and Luoyang

[Download the standalone game](Weathered-Cities.html) using GitHub’s **Download raw file** button, then open it in a WebGL browser. The v15 file includes the artwork and runs offline.

Choose a city, select **Walk inside**, then open **Menu**. Each city's local activity is also stop 10 on **Places**.

* In **Xiangyang**, choose **Fish the Han**. Lift the net as the fish crosses the hoop, or use **Step mode** to move at your own pace. Collect three prints.
* In **Luoyang**, choose **Seal carver**. Change the animal, rim and cut, then choose **Ink & press**. The seal signs all three fish prints, including earlier catches.

**Menu → Journal** shows the collection shared between cities and seasons. Visits keep using the browser’s existing `warfare.cityVisit.v1` journal where available. Storage depends on the browser and file location. The campaign save is separate.

## Development

This review build is self-contained so the campaign engine and its translations can evolve independently. Use the modules and artwork under `dist/` for edits. The modular entry point is [dist/visit.html](dist/visit.html). For a local web preview, run `python3 -m http.server 8000 --bind 127.0.0.1` here and open [the walk](http://127.0.0.1:8000/dist/visit.html).

Run the six city checks and rebuild the single file from this folder with Node.js. The tests exercise simulated controls and geometry. Touch, native fullscreen and frame pacing also need an on-device check.

```sh
for suite in test-*.cjs; do node "$suite" || exit 1; done
node build-visit.cjs > Weathered-Cities.html
```
