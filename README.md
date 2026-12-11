# Taiwan Tour 臺灣漫遊

Watch Taiwan go past as a short film, then pick somewhere to visit.

- **Tour** (`index.html`): a looping film of 13 stops and 50 photographs. Slow camera moves, dissolves and titles are all computed from one clock, so any moment can be scrubbed to. When it pauses, mist, birds and lanterns keep moving.
- **Explore** (`explore.html`): a 3D relief map with 32 places. Each opens a photo gallery, practical notes, Google Maps links and official sites and apps. The high-speed rail and Taiwan Railway trains can be tapped too.
- **Eat** (`eat.html`): dishes region by region, each with a photo and a link to the map.
- **Speak** (`phrases.html`): Mandarin phrases and common signs, with audio from the device’s own voice.
- **Info** (`info.html`): official apps, websites and emergency numbers.

The map, its icons and the film effects are drawn in code, with [three.js](https://threejs.org) and WebGL. Photos are loaded from Wikimedia Commons, each with its credit and licence on screen. No build step.

## Run it

```bash
python3 -m http.server 5181
```

Then open http://localhost:5181.

## Where things are

| File | What it does |
|---|---|
| `js/tour/scenes.js` | The film as data: photos, lines, camera moves |
| `js/tour/film.js` | The projector: transitions, grade, sharpening, mist, birds |
| `js/tour/main.js` | Timeline, titles and playback |
| `js/photos.js` | Every photo, with author and licence (made by `tools/photos.py`) |
| `js/details.js` | Fuller notes and official links for each place |
| `js/travel.js` | Google Maps searches, the two railways, and the Info page’s apps and sites |
| `js/models.js`, `js/core.js`, `js/cine.js` | 3D landmarks and icons |
| `js/explore.js`, `js/places.js` | The map and its text |
| `tools/` | Scripts that made `data/` (one-off) |

## Credits

Photographs belong to the people named beside them, under the Creative Commons licences shown. Official photo thumbnails come from the Tourism Administration's [Open Multimedia Data in Tourism](https://media.taiwan.net.tw/en-us/portal) (Open Government Data License).

Railways © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL). Terrain from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Typeface: Bricolage Grotesque (OFL). three.js (MIT). Visitor figures from Taiwan's 2025 inbound visitor survey.
