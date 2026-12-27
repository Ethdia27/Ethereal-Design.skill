# Ethereal.skill

A skill that teaches Claude to design websites and apps that look like long-exposure film posters.

![Four pages made with the skill: an event site, a timer app, a radio and a night train company](docs/preview.jpg)

Everything in that picture is live HTML. The figures, the crowd, the light trails and the landscape are drawn in the browser by a small dependency-free WebGL script, so there are no stock photos and nothing to license.

## Install

**Claude Code**, as a plugin:

```
/plugin install ethereal --marketplace Ethdia27/Ethereal.skill
```

On versions before 2.1.275, use two steps: `/plugin marketplace add Ethdia27/Ethereal.skill`, then `/plugin install ethereal@ethereal-skill`.

**Claude Code**, as a plain skill:

```bash
git clone https://github.com/Ethdia27/Ethereal.skill
mkdir -p ~/.claude/skills
cp -r Ethereal.skill/skills/ethereal-design ~/.claude/skills/
```

**Claude apps:** zip the `skills/ethereal-design` folder and upload it where you manage your skills.

Any other agent that reads `SKILL.md` files can use the same folder.

## Use

Ask for what you want in ordinary words:

> Make a landing page for my string quartet. It should feel like a photograph of the last note.

> Restyle the sign-in and empty states of this app to feel nocturnal and cinematic. Leave the tables alone.

> Give this portrait the double-exposure look and build a one-page portfolio around it.

## The idea

Someone opened a shutter for half a second. The world smeared, one thing held still, and a designer set type on the result. Six rules follow from that:

1. One still thing, in a world that moves
2. Blur has a direction
3. One hue, one hot colour
4. Loud once, quiet everywhere else
5. Text lives at the edges
6. Type borrows its colour from the light in the picture

And one more for apps: the atmosphere should *mean* something. In the timer the crowd slows as your minutes pass. In the radio the trails stop when you pull over.

## Four moods

| | |
|---|---|
| ![](docs/apparition.jpg) | ![](docs/stillness.jpg) |
| **Apparition.** Teal haze, a vermilion ghost, script capitals | **Stillness.** A cold blue crowd and one person not moving |
| ![](docs/ember.jpg) | ![](docs/passage.jpg) |
| **Ember.** Night road, tail-lights, a big serif italic | **Passage.** Dusk through a train window, signal orange |

They are starting points. The skill also explains how to derive a new mood from a photograph.

## What is inside

```
skills/ethereal-design/
  SKILL.md                      the rules, the order of work, what breaks the look
  assets/ethereal.js            atmosphere engine: four scenes, plus a treatment for your own photos
  assets/ethereal.css           tokens, moods, components
  assets/starter.html           a page to copy
  scripts/check-legibility.cjs  measures text contrast against the rendered picture
  scripts/export-still.cjs      any scene as PNG or JPEG, for native apps and social cards
  references/                   moods, typography, atmosphere, interface, platforms
examples/                       the four pages above
```

## Without Claude

The assets work on their own:

```html
<html data-mood="ember">
<link rel="stylesheet" href="ethereal.css">
<div class="eth-scene" data-ethereal="trails" data-focus="0.6 0.5" aria-hidden="true"></div>
<script src="ethereal.js"></script>
```

To see the examples, clone the repository and open `examples/index.html`. No build step.

## Legibility

Text on a moving picture is easy to get wrong, so the skill measures it. The checker hides the text, screenshots what is behind it, and compares each line with those pixels:

```bash
npm i -D playwright && npx playwright install chromium
node skills/ethereal-design/scripts/check-legibility.cjs examples/ember.html
```

All the example pages pass at 1440×900 and 390×844. The engine draws a single still frame under `prefers-reduced-motion`, and pauses when it is off screen.

The SwiftUI, React Native and Flutter notes in `references/platforms.md` are starting points and have not been compiled here.

## Licence

[MIT](LICENSE). The fonts load from Google Fonts under their own open licences. The example businesses are made up; the sleep study quoted in *Almost asleep* is real.
