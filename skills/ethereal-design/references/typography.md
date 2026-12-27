# Typography

One loud voice, one quiet voice. The loud one appears once per view and carries the mood. The quiet one is a neutral grotesque that does everything else and is never asked to be interesting.

## Pairings (all on Google Fonts, all open licence)

| mood | loud | swash | quiet |
|---|---|---|---|
| apparition | Inter Tight 400, tracking -0.065em, lowercase | Ballet | Inter Tight 400/500 |
| stillness | Libre Caslon Display, capitals, -0.045em | Pinyon Script | Inter Tight |
| ember | Newsreader 400 italic at its display optical size, -0.045em | none | Inter Tight |
| passage | Anybody, width 150, weight 900, capitals | Monsieur La Doulaise, as handwriting | Inter Tight |

```
apparition  family=Ballet:opsz@16..72&family=Inter+Tight:wght@400;500
stillness   family=Inter+Tight:wght@400;500&family=Libre+Caslon+Display&family=Pinyon+Script
ember       family=Inter+Tight:wght@400;500&family=Newsreader:ital,opsz,wght@1,6..72,400
passage     family=Anybody:wdth,wght@150,900&family=Inter+Tight:wght@400;500&family=Monsieur+La+Doulaise
```

Other loud faces that suit the style: Gloock, Playfair Display italic, Archivo at width 125 weight 900, Unbounded 800. Other swashes: Imperial Script (restrained), Mea Culpa (heavier, survives small sizes), Luxurious Script. If the project already has a display face, try it first with tighter tracking and three times the size before replacing it. For production, self-host the files (Fontsource has all of these) so the title does not flash in a fallback.

Check the script when the text is not English. None of the loud or swash faces in the table except Inter Tight has Cyrillic or Greek, and Libre Caslon Display and Monsieur La Doulaise lack Vietnamese. Playfair Display and Unbounded cover Cyrillic. Use a loud face that covers the language and skip the swash if it does not; a fallback glyph in the middle of a title is worse than a plain title.

## The swash

One or two capitals of a word are set in an ornate script while the rest stays in the display face. The contrast between a wild letter and a plain word is the whole effect, so keep it to one word in the page.

```html
<h1 class="eth-loud" aria-label="Almost asleep">
  <span aria-hidden="true">almost</span>
  <span aria-hidden="true"><b class="eth-swash">A</b>sleep</span>
</h1>
```

- `aria-label` with the plain words goes on the heading and the pieces are hidden, or a screen reader may read "A sleep".
- Set the script at 1.3 to 1.7em. Its line-height is 0, so it cannot push the lines apart.
- Fix the gap by hand with a negative margin until the capital touches the next letter. No default is right for every pair.
- Let the flourish cross the line above and hang into the margin. Keep it off small text.
- Good capitals: A, D, K, M, N, R, S, T. Weak: I, J, O, and anything that turns into another letter. Read the word cold; if you hesitate, choose another letter.

## Sizes

| class | size | for |
|---|---|---|
| `.eth-loud` | 64 to 192px, fluid | the one title |
| `.eth-title` | 32 to 60px | section titles |
| `.eth-lead` | 20 to 28px | one sentence under the title, list item names |
| body | 16 to 18px | reading |
| `.eth-note` | 15px, up to 62 characters | the poster paragraph |
| `.eth-micro` | 13px | pinned facts, captions. Never smaller |

Printed posters use 6pt text. Screens cannot, and people cannot lean in to a phone in the same way. The feeling of tiny type comes from the ratio, so make the loud word louder and leave the small text at 13px.

A long single word can outgrow a phone. Set `--eth-size-loud` on that heading, e.g. `--eth-size-loud: clamp(2.6rem, .6rem + 10.6vw, 9.5rem)`, and check at 360px.

## Details

- Track big type tight and small type almost normal. Wide-tracked small capitals are from another style.
- Title line-height is .86 to 1.02. Lines should nearly touch.
- Lowercase and sentence case for anything small. Capitals only where the loud face is a capitals face.
- Justified text is a poster habit that works for one paragraph of 45 to 62 characters on a wide screen. `.eth-note[data-justify]` turns itself off on phones.
- `[ brackets ]` mark links (`.eth-link`). They are the style's only ornament, so they should always mean "you can press this".
- Set big numerals in the quiet face, light and tight, as an anchor in the corner opposite the title: a date, a time, a price.
- Weight 400 almost everywhere, 500 on buttons. Bold belongs to `passage` titles.
