# Interface

How the poster becomes a product. The rule is simple: **pictures for arriving, still water for working.** People meet the atmosphere on the first screen, in an empty state, at the end of something. While they read, compare or type, they get a flat ground, hairlines and good type.

## How much atmosphere

| screen | picture |
|---|---|
| landing, launch, event, portfolio cover | full screen |
| a single-purpose app screen (timer, player, check-in) | full screen, `data-motion` .5 to 1, controls pinned to the bottom |
| onboarding, sign-in, empty state, success, 404 | full screen or half, very few words |
| list, detail, article, checkout | a band at the top that drains into the ground, or none |
| dashboard, table, settings, admin | none. Mood palette and type only, hot colour for the one thing that needs attention |

## Layout

- `.eth-poster` has three rows: pinned top, open middle, pinned bottom. Four corners are four places for facts; use two or three.
- Margins are the same everywhere (`--eth-edge`). A title may break out of it optically, text may not.
- Ground sections want lopsided columns (5 and 7 of 12), the title in the narrow one and the content in the wide one.
- Separate with space first, then a hairline (`.eth-rows`), then a change of tone (`data-tone="deep"`). Boxes come last and are rarely needed.
- Corners are square. Print has no border radius.
- No drop shadows. Depth comes from blur and tone.

## Components

| need | use | notes |
|---|---|---|
| main action | `.eth-btn` | one per view. Hover leaves a ghost, like a second exposure |
| the one hot action | `.eth-btn[data-kind="hot"]` | only if the hot colour is not already busy in the picture |
| secondary | `.eth-btn[data-kind="line"]` or `.eth-link` | |
| navigation | three to five `.eth-link` in `.eth-pins` | words, no hamburger until they truly do not fit |
| text field | `.eth-input` | label above, underline, 16px or larger so iOS does not zoom |
| a few options | `.eth-pick` with radios | the chosen one is sharp, the rest are quiet |
| list | `.eth-rows` | big name, quiet detail, number in tabular figures |
| dialog | `dialog.eth-sheet` | bottom sheet on phones, centred on wide screens; call `still(1)` when it opens |
| big fact | `.eth-numeral` | |

**Tabs in an app:** words along the bottom edge, 44px tall, the current one in ink and the others quiet, on a shade. No pill, no floating bar.

**Tables:** 13 to 15px, tabular figures, hairlines between rows only, first column in text colour and the rest quiet. On a phone turn each row into two lines instead of scrolling sideways.

**Charts:** series in `--eth-light` and `--eth-quiet`, the one that matters in hot. Thin bars or a single line, values written next to the marks, no grid.

**Media cards:** the picture itself, square corners, name below it in lead size. Text over the image only with a shade.

## States

- **Focus:** the sharpest thing on screen. 2px ink outline with a 4px gap. Never remove it.
- **Hover:** something separates or drifts a few pixels. Brackets open, a ghost slides out. No scaling, no glow.
- **Loading:** keep the scene moving and say what is happening in one quiet line. Skeleton blocks belong to another style. If progress is known, drive `still()` with it.
- **Empty:** the picture and one sentence about what will be here, plus the action that fills it.
- **Error:** the hot colour is probably already in use, so colour alone cannot say "error". Write what went wrong next to the field in full text colour, and add the hot underline as support (`aria-invalid="true"`).
- **Success:** the world goes still. One line.
- **Disabled:** half opacity, and say nearby what is missing.

## Motion

Everything moves like something heavy seen through a slow shutter: quick to start, long to settle.

- Easing `--eth-drift` (`cubic-bezier(.16,.84,.3,1)`), .4 to .7s for controls, 1.2 to 1.5s for the poster.
- `.eth-develop` brings words in blurred and slightly sheared, then sharp. Stagger with `style="--i:2"`. Use it on the poster only.
- Between app screens, the outgoing view blurs and fades (about .6s) while the incoming one sharpens. What you stop using goes out of focus.
- Only `transform`, `opacity`, colour, and `filter: blur()` on small, short-lived elements.
- No parallax and no scroll hijacking. The scene is already moving; the page should hold still under the thumb.
- Text is in the page and visible without scripts or scrolling. Never make reading wait for an animation.
- Under `prefers-reduced-motion` the scene is one frame and words are simply there. Test it: it should look like the printed poster.

## Phones and native feel

- Use `100svh`, and `viewport-fit=cover` with the safe-area insets (the poster has them) so the picture runs under the notch.
- Actions go in the lower third. The picture has the upper two.
- Set `theme-color` to the mood's top-edge colour so the browser bar joins the picture.
- A night palette at night should also be dim. If an app is used in bed, lower `data-motion` and avoid large areas of `--eth-light`.
