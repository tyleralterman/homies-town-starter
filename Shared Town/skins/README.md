# Town skins

Add a file here, list it in index.mjs and run `npm run build`. Nothing else in the town changes.

- `dates` switches it on and off by itself, New York time. Leave it out for a skin people choose by hand.
- `land`, `leaf` and `cap` repaint open ground, treetops and rooftops. Give six colours: sunrise, day, afternoon, sunset, dusk, night. `amount` 0 to 1.
- `settle` is what lies on members' homes and garden pads. Six colours again.
- `time` is the time of day the town opens on, 0 to 5, or -1 to follow New York. Visitors can still change it.
- `falling` is what drifts down on a calm day: colour, count, speed, drift, size. Rain and snow take over when they come.
- `grade` tints the painted valley, six [r,g,b] multipliers. `air` colours and dims the light on homes and people. `glow` is how strongly the lamps light what is near them.
- `kit.lantern(x,y,z,colour,size)` hangs a paper lantern and `kit.glow(x,y,z,colour,reach,strength)` adds light with no bulb. Every bulb, lantern and glow colours the snow, buildings, homes and people around it. engine/lamplight.js works that out once, so more lights cost almost nothing per frame.
- `decorate(kit)` builds shared decorations. Use metres from `kit.at(u,d)`. `kit.light(x,y,z,colour,size)` adds a bulb. `kit.string(a,b,sag)` hangs a strand.
- `home(kit,n)` dresses one garden. `n` is a stable number for that plot. Keep it neutral. Don't guess what a neighbour celebrates.
- `night(now)` may return 'fireworks'.

`npm run build` reads the painted terrain into a small mask and a survey of trees and rooflines. Both travel inside map.js, so the server needs no change. `kit.trees`, `kit.roofs`, `kit.paths` and `kit.drift` use that survey.

The interface can follow along with `html[data-skin="id"]` rules in web/map.html and web/theme.css.

`?skin=holiday` or `?skin=classic` on /map.html previews a look. Visitors can pick one under Map controls → Town look.

## Light in the air, and the hooks a skin needs

Everything a place looks like lives in the skin file, as positions in valley metres and colours. `engine/enchant.js` only draws it.

- `kit.beam(from, to, colour, {w0, w1, p, sway, speed})` hangs a shaft of light. `sway` makes it sweep, like a searchlight.
- `kit.cast(kind, x, z, width, length, colour, strength, yaw, y)` throws a pattern on the ground: glass, star, flake, spots, ice, frame, mist or ripple.
- `kit.glow` with a reach over 6.5 metres casts shadows from the painted buildings and trees. They are worked out once, when the decorations change.
- `kit.spot(x, z)` places a prop in valley metres. `kit.place(u, d)` uses street coordinates.

If the engine underneath is replaced, a skin needs these from it:

1. The painted plates with matching `depth` and `ids` images, and the camera that made them (`skyCam`).
2. `landY`, `channel`, `streamWidth` and `xy`, for ground height, the river and street coordinates.
3. The shape helpers in `loom.js` (`box`, `ball`, `tube`, `ring`, `line`, `path`, `group`) and `fuse`.
4. The backdrop shader's `cover`, `land`, `leaf`, `cap`, `grade`, `lamps` and `lampPower` uniforms.
5. `homeMaterial`, `padMaterial` and `blockMaterial` with their `settle` uniforms, so snow lands on homes.
6. `addresses`, for each home's position, and a call to `dressTown(items)` when homes change.
7. One call to `initializeSkins()` at the start, `stepSkin(now)` each frame, and `paintSkin(v, w, u)` when the time of day changes.

## Seasons and weather

A look with dates goes first. The rest of the year belongs to the four seasons in `seasons.mjs`.

- `at(day)` returns a season's look for one day of the year, so blossom opens and falls and leaves turn a little at a time. `leaves(r, s, x, y)` gives each tree its colour. `peak` is the day shown when someone tries a season out of season.
- The weather is New York's own. `sky.mjs` on the server asks the US National Weather Service about Central Park every 12 minutes, and hands every visitor the same few numbers at `/sky.json`. Visitors' browsers never contact the service, and nothing about the town is sent. With no news for four hours the town shows a calm day.
- `weather.mjs` turns those numbers into what the map draws. Its make-believe weather is only for someone trying on another season.
- Until January 2, 2027, `keptSnow` in `weather.mjs` keeps the town snowy. It ends by itself at midnight in New York, and can be deleted after that.
- A holiday look with `bare` has snow on the ground only while Central Park does. Its lights stay either way. The daily report gives the measured depth, and `sky.mjs` estimates in between.
- `engine/weather.js` draws it. `engine/weather-life.js` lets people notice: umbrellas, scarves, catching snowflakes, watching fireflies. It never changes where anyone goes or who they are with.
- `kit.scatter('flower' or 'leaf', [[x,y,z,colour,size]])` dresses the ground in one draw. `kit.clear(x,z,room)` says whether a spot is free of paths, water and doors.
- Under reduced motion nothing falls, but the colours, the snow on the ground and the umbrellas stay.
- To look at another date, shift `Date` in the page before it loads. Everything follows it: season, daylight and weather.
