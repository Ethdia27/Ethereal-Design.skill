# Moods

A mood is six colours, a display voice and a scene. The six roles are the same everywhere, which is what lets the CSS and the shaders share one palette.

| token | role | how much of the screen |
|---|---|---|
| `--eth-void` | darkest tone, and the ground under dense content. Tinted, never `#000` | 25 to 40% |
| `--eth-deep` | shadow side of the hue | 20 to 30% |
| `--eth-field` | the hue that owns the screen | 20 to 35% |
| `--eth-light` | where the light comes from | 5 to 15% |
| `--eth-hot` | the one warm thing | 2 to 6% (`ember` is the exception: the heat *is* the light) |
| `--eth-ink` | display type, borrowed from the light | the type only |

`--eth-text` (reading text), `--eth-quiet` (secondary text) and `--eth-on-hot` (text on the hot colour) are for interface work. Keep `--eth-quiet` at 4.5:1 or better on `--eth-void`.

## The four

**apparition**: void `#23281f`, deep `#26575b`, field `#43909a`, light `#84a5a4`, hot `#f0431a`, ink `#dcf2b6`
Teal air and brown earth, a figure exposed several times, a vermilion veil dragged off the head. For things about the mind, the body, perception, art, sleep, fashion, theatre. It is the most lyrical of the four, so give it real content to hold on to.

**stillness**: void `#0c161b`, deep `#16384a`, field `#2d76a3`, light `#8fd0ee`, hot `#e8452c`, ink `#f0eeb8`
Cold blue street, everyone passing, one pale head not moving. For focus, privacy, solitude, city life, finance that wants to feel calm, anything whose promise is quiet in the middle of noise. The best base for apps: blue is the easiest hue to read on.

**ember**: void `#12140b`, deep `#3a1a12`, field `#9a2b1d`, light `#ffdf9c`, hot `#e8451f`, ink `#ffffff`
Olive black, tail-lights, sparks. For music, nightlife, cars, film, food over fire, launches. Keep the black slightly green; it is what makes the red look like film and not like an error state.

**passage**: void `#170f12`, deep `#3d3a3f`, field `#85858f`, light `#dfe2e4`, hot `#ff5316`, ink `#ff5316`
Overcast dusk behind glass, one signal orange. For travel, journals, logistics, architecture, documentary, farewell. The only mood where the ink *is* the hot colour, so the type is the event. Orange fails against mid-grey, so keep type on the dark frame or the land and off the sky.

## Deriving a fifth

Start from a photograph, or from one you can describe exactly: place, hour, weather, what is moving.

1. **Field.** Take the most common mid-tone. Push chroma until it is clearly a colour, then stop before it looks like a brand.
2. **Void.** The darkest shadow in the picture, usually leaning *away* from the field: warm brown-green under teal, olive under red, wine under grey. That small disagreement is what makes it look photographed.
3. **Deep.** Between void and field, closer to the void.
4. **Light.** The sky, lamp or window. Paler and less saturated than the field, often shifted 10 to 20° toward yellow or cyan.
5. **Hot.** Across the wheel from the field, at full strength. If the subject has its own object (a coat, a balloon, a brake light), use that object's colour. On an already warm picture, use the hottest part of the same light.
6. **Ink.** The light, lifted until it reads: at least 7:1 on void (an ink that doubles as the hot colour can go down to 5:1, at display sizes only).

```css
[data-mood="thaw"] {
  color-scheme: dark;
  --eth-void: #1c1a22;  --eth-deep: #4a4560;  --eth-field: #8d86a8;
  --eth-light: #d8d3dc; --eth-hot: #d9e021;   --eth-ink: #eef08a;
  --eth-text: #f4f1f5;  --eth-quiet: #c3bdcc; --eth-on-hot: #15140a;
  --eth-display: "Gloock", Georgia, serif;  --eth-swash: "Mea Culpa", cursive;
  --eth-display-weight: 400; --eth-display-width: 100%;
  --eth-display-track: -.03em; --eth-display-lead: .95;
}
```

Any scene takes any palette, so `trails` in the `stillness` colours is a cold motorway and `crowd` in `ember` is a club. Try the obvious swap before writing a new scene.

## Pale versions

The style does work light: fog, snow, overexposed film. Keep the same roles and turn the ground over. `--eth-light` becomes the ground, `--eth-ink` becomes a deep tinted tone (not black), and the blur drags *shadow* instead of light. Set `color-scheme: light` and check `--eth-quiet` again, since it is the token that fails first. Do not produce a light theme by inverting a dark one; it is a different photograph. If the product must offer both, choose two moods.

## Several moods in one product

One mood per page. Across a product, a mood can mark a place or a time (day and night, each album, each destination), and `data-mood` works on any section. Do not use moods as decoration for feature one, two and three.
