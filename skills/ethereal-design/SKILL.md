---
name: ethereal-design
description: Design and build ethereal, cinematic websites and app interfaces that look like long-exposure film posters. Motion-blurred atmosphere, one hue with one hot accent, film grain, huge display type against tiny text pinned to the edges, one still thing in a moving world. Use this skill whenever someone wants a site, landing page, app screen, portfolio, event page, music or wellness product, or component to feel ethereal, dreamy, atmospheric, moody, cinematic, hazy, nocturnal, ghostly, poetic, editorial or poster-like, or mentions motion blur, long exposure, double exposure, light trails, duotone, grain or script swash lettering, even if they never say "ethereal". Also use it to restyle an existing interface in that direction or to treat photos this way. Ships a WebGL atmosphere engine, CSS tokens and components, four moods, and a script that checks text contrast against the rendered picture.
license: MIT
---

# Ethereal design

The look comes from photography, not from effects. Someone opened a shutter for half a second: the world smeared, one thing held still, and a designer set type on the result. Keep that story in mind and most decisions make themselves. Lose it and you get generic "dreamy" web: pastel blobs, glass cards, sparkles.

## The six rules

1. **One still thing.** The world blurs so that something can be sharp. In an interface the still thing is what the person came for: the title, the timer, the field they are typing in. If everything is soft, nothing is ethereal, it is only out of focus.
2. **Blur has a direction.** A camera or a subject moved, so light drags along a line. Gaussian blur (`filter: blur()` on circles, `backdrop-filter`) has no direction, and that is why it reads as a UI effect and not as a picture.
3. **One hue, one heat.** One hue family owns the whole screen, from near-black to pale. One hot colour appears once or twice, in a few percent of the pixels. The heat is where the eye goes first, so spend it on the thing that matters: the figure, or the main button, or today's bar.
4. **Loud once, quiet everywhere else.** One display word or phrase at enormous size, and everything else small in one plain grotesque. Aim for at least 8:1 between them on desktop. Middle sizes are what make a page look like a template.
5. **Text lives at the edges.** Pin small text to corners and margins like credits on a poster and leave the middle to the picture. Emptiness is doing work here; resist filling it.
6. **Type borrows its colour from the light in the picture.** Pale lime from a teal sky, cream from a lamp, orange from a sunset. Pure white is right only when the light source is white hot. Black is always tinted.

## Work in this order

1. **Find the picture.** Say in one sentence what is moving, and what is still, for *this* subject. "Commuters stream past someone who has stopped" is a picture. "An abstract dreamy gradient" is not. A bakery might be flour in the air and one loaf; a bank might be a night street and one lit window. If there is a real photograph, use it.
2. **Pick or derive a mood.** Four are built in. Each is a palette, a display voice and a scene that belong together:

   | `data-mood` | feels like | display voice | scene |
   |---|---|---|---|
   | `apparition` | teal haze, a figure exposed twice, vermilion ghost | tight light grotesque with ornate script capitals | `apparition` |
   | `stillness` | cold blue crowd, one person not moving | high-contrast roman capitals, script initial | `crowd` |
   | `ember` | night road, crimson light trails | large serif italic, one or two words | `trails` |
   | `passage` | grey dusk through a train window, signal orange | ultra-wide black grotesque, stacked | `passage` |

   If none fits the subject, make a fifth. Do not bend a subject into a mood because the mood is available. Read [references/moods.md](references/moods.md) for the palettes, when each one fits, and how to derive a new one from a photograph.
3. **Build the ground.** Copy `assets/ethereal.css` and `assets/ethereal.js` into the project (they are dependency-free) and start from `assets/starter.html`. In an existing codebase, keep its framework and conventions and move the tokens over; [references/platforms.md](references/platforms.md) covers React, Tailwind, SwiftUI, React Native and still export.
4. **Compose the poster.** Place the subject off-centre with `data-focus`, and give phones their own crop with `data-focus-narrow`. Put type where the picture is already dark or already calm. Only then add a shade.
5. **Set the type.** [references/typography.md](references/typography.md) has the pairings, the swash technique, sizes and tracking.
6. **Carry it into the dense parts.** Lists, forms, tables and settings sit on *still water*: a flat ground in the darkest or second-darkest tone, hairlines, no picture. [references/interface.md](references/interface.md) has components, states and motion.
7. **Check it.** See below. Do this before you call it finished, not only when something looks wrong.

## Minimum page

```html
<html lang="en" data-mood="stillness">
<link rel="stylesheet" href="ethereal.css">
<body class="eth">
  <header class="eth-poster" data-drain>
    <div class="eth-scene" data-ethereal="crowd" data-focus="0.7 0.5" data-focus-narrow="0.5 0.44" aria-hidden="true"></div>
    <div class="eth-shade" data-from="bottom"></div>
    <nav class="eth-pins eth-micro" aria-label="Main">…</nav>
    <h1 class="eth-loud">…</h1>
    <div class="eth-pins" data-at="bottom">…</div>
  </header>
  <section class="eth-ground">…</section>
  <script src="ethereal.js"></script>
</body>
```

`.eth-poster` is the full-screen picture, `.eth-pins` spreads small text along an edge, `.eth-shade` darkens one edge under text, `.eth-ground` is still water, `data-drain` lets the picture run out into the ground below without a hard line. Load the fonts yourself; the CSS only names them.

## Let the atmosphere mean something

A background that only drifts is wallpaper. `el.ethereal.still(0..1)` slows the world down, and tying that to the product is the strongest move this style has:

- a focus timer whose crowd slows as the minutes pass, so the picture is the progress bar
- a radio whose light trails stop when it is paused
- any page that goes still while a dialog is open or someone is typing

One such link per product is enough. Look for the state change that matters most to the person using it.

## Words

Write the way the picture feels: few words, concrete, present tense. Name a thing someone can see ("a staircase appears, and you drop off the last step"). Avoid the vocabulary of dreaminess itself (ethereal, journey, elevate, whisper, embrace); the picture already says it. Buttons still say plainly what happens.

## What breaks the look

- Rounded translucent cards floating over the picture. If text needs a panel, use still water or a shade.
- A second accent colour, or the hot colour on every link and icon.
- Purple-to-pink gradients, blurred circles, stars, sparkles, lens flares.
- A drawn face. Turn people away, put them in shadow or crop them, or use a photograph.
- Everything centred. The posters behind this style are asymmetric; centre only one short title over a symmetric scene.
- Labels that explain the design ("scroll to explore", "01 / 04", "est. 2024"). Pinned text must be information: a date, a place, a price, a way in.
- Entrance animation on every section. Once, on the poster, is enough.

## Check it

This style puts text on moving pictures, which is exactly where legibility quietly fails, so measure it:

```bash
node <skill>/scripts/check-legibility.cjs page.html                 # desktop and phone
node <skill>/scripts/check-legibility.cjs page.html --click "#open" # with a dialog open
```

It hides the text, screenshots what is behind it, and reports the contrast of each line against those pixels (4.5:1, or 3:1 for large type), plus clipped text, sizes under 13px, tap targets under 44px, sideways scroll and script errors. It needs Playwright; without it, screenshot the page and judge the worst spot under each line by eye, and say that it was not measured.

When a line fails, fix it in this order, because each step costs the picture more than the one before:
1. move the text to a darker or calmer part of the picture
2. move the picture: `data-focus`, `data-scale`
3. extend a shade: `style="--reach:70%; --dark:70%"`
4. change the text colour

Then look at real screenshots at 1440 and 390 wide and ask: What is the still thing? Is there exactly one loud thing? If the type were removed, would this still be a picture worth looking at?

The rest is ordinary care: `aria-hidden` on scenes, `aria-label` on headings broken up for swashes, visible focus, and no information carried only by the picture. Reduced motion is handled by the engine and CSS (one developed frame, no drift); keep it that way in anything you add.

## Files

- `assets/ethereal.css` tokens, four moods, components
- `assets/ethereal.js` the atmosphere engine: `apparition`, `crowd`, `trails`, `passage`, and `photo`, which gives any photograph the long-exposure treatment
- `assets/starter.html` a page to copy
- `scripts/check-legibility.cjs` contrast against rendered pixels
- `scripts/export-still.cjs` a scene as PNG or JPEG, for native apps and social cards
- `references/moods.md` · `typography.md` · `atmosphere.md` (engine options, photos, writing a scene, image prompts, performance) · `interface.md` · `platforms.md`
