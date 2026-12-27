# Atmosphere

- [Options](#options)
- [Placing the picture](#placing-the-picture)
- [Photographs](#photographs)
- [Generating or commissioning images](#generating-or-commissioning-images)
- [Writing a new scene](#writing-a-new-scene)
- [Performance](#performance)
- [Without WebGL](#without-webgl)

## Options

```html
<div class="eth-scene" data-ethereal="trails" data-focus="0.6 0.53" data-focus-narrow="0.54 0.5"
     data-motion="1" data-scale="1" aria-hidden="true"></div>
<script src="ethereal.js"></script>
```

| attribute | meaning |
|---|---|
| `data-ethereal` | `apparition`, `crowd`, `trails`, `passage`, `photo` |
| `data-focus` | where the still subject is, as `x y` from the top left, 0 to 1 |
| `data-focus-narrow` | the same for elements taller than wide. Nearly always needed |
| `data-scale` | subject size. 2 or more crops in for a second, closer view |
| `data-motion` | speed and smear, 0 to 2. Around .6 is right behind an app someone uses all day |
| `data-time` | starting moment. Two scenes on a page want different values |

Colours are read from the `--eth-*` properties on the element and must be `#rrggbb`. After changing a mood, focus or option from script, call `el.ethereal.refresh()`.

`el.ethereal.still(1)` eases the world to near-stillness, `still(0)` lets it go. Any value between works, so a timer or an upload can drive it.

Scripts placed after `ethereal.js` can use `el.ethereal` immediately if the element is above the script tag.

## Placing the picture

The scenes know where they are quiet:

| scene | calm area for text | avoid |
|---|---|---|
| apparition | the side away from the figure, and the lower quarter | the veil: pale ink on vermilion is about 3:1 |
| crowd | lower half, once shaded; the coat of the still figure | upper corners, where the light streaks are |
| trails | upper left, and either side of the horizon | the plume, upper right |
| passage | the window frame at the left, and the land | the sky, for orange type |

Keep the subject between 60 and 78% across on a wide screen, so the title has the left. On a phone, put the subject in the upper or middle third and the words at the bottom, near the thumb, or the title on top and the subject below it.

## Photographs

A real photograph beats a generated scene when there is a real subject: a person, a product, a place. `photo` gives it the treatment: directional smear everywhere except around the focus, highlights that drag further than shadows (as they do on film), a duotone in the mood's colours, and optionally a hot double exposure.

```html
<div class="eth-scene" data-ethereal="photo" data-src="portrait.jpg" data-focus="0.5 0.4"
     data-angle="65" data-radius="0.3" data-tone="0.85" data-ghost="0" aria-hidden="true"></div>
```

- `data-angle` should follow something in the picture: a street, a shoulder, a wing. An angle that fights the picture looks like a filter.
- `data-radius` is the sharp area. Fit it to a face (.2 to .3) or a figure (.4).
- `data-tone` near 1 for mixed or ugly source colours, .5 for a photo that already has good light.
- `data-ghost` .4 to .9 adds the vermilion exposure. Leave it at 0 where someone must be recognised.
- Choose sources with one subject, a clear dark area and some bright points. Flat daylight gives mud.
- The file must be same-origin or served with CORS headers, and opened over http, not `file://`.
- If the image carries information, do not hide it: drop `aria-hidden` and use `role="img"` with an `aria-label`.
- Get permission for photographs of people, and do not ghost or smear someone who has not agreed to be shown that way.

## Generating or commissioning images

If the project has an image model or a photographer, brief the camera, not the feeling:

> [one subject, turned away or looking down, sharp] in [a place where everything else moves], half-second exposure, [direction] motion blur on everything but the subject, [time of day and light source], [field colour] cast with a single [hot colour] [object], fine film grain, lifted blacks, large empty area at [where the type goes], no text

Ask for the empty area explicitly. Images without room for type are the most common failure.

## Writing a new scene

When the subject has its own picture, add a scene. In `ethereal.js`, `SCENES.name` is an array of GLSL lines with a `main()`. The shared header gives you `fbm`, `vn` (value noise), `hash`, `rot`, `cap` (tapered capsule), `ell` (ellipse), `smin` (smooth union), `ink(d, w)` (a shape with an edge `w` wide), `amp()` (current smear, already reduced by `still`), the uniforms `uRes uFocus uT uStill uMotion uScale`, the palette `cVoid … cInk`, and `finish()`.

1. Coordinates: `vec2 p=(gl_FragCoord.xy-uFocus*uRes)/uRes.y;` puts the subject at 0,0 with the screen height as 1, so it survives any aspect ratio.
2. **Air:** noise stretched along the direction of motion. `fbm(vec2(w.x*1.3, w.y*26.))` with `w=rot(a)*p` is the most useful line in the file. A ratio of about 1:20 looks like a shutter; 1:3 looks like cloud.
3. **Things that move:** draw the shape 5 to 14 times along its path and average. Offset each pixel by `hash(gl_FragCoord.xy)` so the copies melt together instead of showing steps.
4. **The still thing:** the same shape once, with `ink(d,.004)`.
5. **Heat:** one place only.
6. End with `gl_FragColor=vec4(finish(c,uv),1.);`. The dither in `finish` is what stops dark gradients from banding.

Keep it to simple silhouettes. Blur does the drawing, and a suggestion of a coat beats a detailed one. Fade out any line thinner than a pixel, or it breaks into dots. Lines are joined with newlines, so `//` comments inside the strings are safe.

## Performance

The engine draws about half a million pixels at most 30 times a second and lets CSS scale it up, since the picture is soft anyway. It stops when off screen, when the tab is hidden and under reduced motion.

- One scene in view at a time. Two or three on a page are fine if they are not visible together.
- Never put `filter`, `backdrop-filter` or `mix-blend-mode` over a running scene. Each forces a full-screen repaint every frame, which phones cannot keep up with.
- Over a WebGL canvas, give large opaque sheets a background of 99% and not 100%. Chromium can otherwise cull the wrong end of the canvas. `.eth-sheet` already does this.
- `crowd` is the heaviest. For an app that stays open for hours use `data-motion=".5"`, or a still from `scripts/export-still.cjs`.
- Software rendering (virtual machines, some CI) is slow but correct. Allow a few seconds before a screenshot.

## Without WebGL

`.eth-scene` has a CSS gradient in the mood's colours that shows until the first frame and stays if WebGL is missing. For email, or a strict budget, export a still and use it as an ordinary image:

```bash
node <skill>/scripts/export-still.cjs --scene trails --mood ember --size 2400x1350 --focus "0.6 0.5" --out hero.jpg
```
