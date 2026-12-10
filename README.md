# Taiwan Tour 臺灣漫遊

Sit by the window and watch Taiwan go past, then pick somewhere to visit.

- **Tour** (`index.html`): a looping nine-minute journey in 13 scenes, by train, boat, bus and car, with stops in a Jiufen teahouse and a Beitou hot spring. Pausing stops the vehicle, not the world.
- **Explore** (`explore.html`): a 3D relief map with 22 places and what to see at each.

Everything on screen is drawn in code with [three.js](https://threejs.org). There are no premade icons, models or textures, and no build step.

## Run it

```bash
python3 -m http.server 5181
```

Then open http://localhost:5181.

## Where things are

| File | What it does |
|---|---|
| `js/core.js` | Plants, water, sky, weather, birds |
| `js/cine.js` | The film look: cloud-filled sky, forested mountains, sea, leaf-by-leaf plants, final grade |
| `js/models.js` | Landmarks and icons |
| `js/tour/scenes.js` | The 13 scenes |
| `js/tour/cabins.js` | Vehicle interiors |
| `js/tour/main.js` | Timeline and playback |
| `js/explore.js`, `js/places.js` | The map and its text |
| `tools/` | Scripts that made `data/` (one-off) |

## Credits

Railways © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL). Terrain from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Typeface: Bricolage Grotesque (OFL). three.js (MIT). Visitor figures from Taiwan's 2025 inbound visitor survey.
