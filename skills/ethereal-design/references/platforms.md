# Platforms

Keep the project's stack. What has to move over is the tokens, the engine or a still from it, and the type.

- [React and Next.js](#react-and-nextjs)
- [Vue, Svelte, others](#vue-svelte-others)
- [Tailwind](#tailwind)
- [SwiftUI](#swiftui)
- [React Native and Flutter](#react-native-and-flutter)
- [Exported stills](#exported-stills)

## React and Next.js

`ethereal.js` attaches `window.Ethereal` and does nothing when imported on a server. Leave out `data-ethereal`, so React and not the auto-mount owns the instance.

```tsx
'use client';
import { useEffect, useRef } from 'react';
import './ethereal.js';

type Scene = 'apparition' | 'crowd' | 'trails' | 'passage' | 'photo';
type Props = { scene: Scene; focus?: string; focusNarrow?: string; motion?: number; scale?: number; src?: string; still?: number };

export function EtherealScene({ scene, focus, focusNarrow, motion, scale, src, still = 0 }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const inst = useRef<any>(null);

  useEffect(() => {
    const s = (window as any).Ethereal.mount(el.current, { scene, focus, focusNarrow, motion, scale, src });
    inst.current = s;
    return () => s.destroy();
  }, [scene, focus, focusNarrow, motion, scale, src]);

  useEffect(() => { inst.current?.still(still); }, [still, scene]);

  return <div ref={el} className="eth-scene" aria-hidden="true" />;
}
```

If the mood changes at runtime, call `inst.current.refresh()` afterwards. Load fonts with `next/font` and point `--eth-display`, `--eth-swash` and `--eth-quiet-face` at its variables.

## Vue, Svelte, others

The same three calls: `Ethereal.mount(el, options)` when the element exists, `still()` as state changes, `destroy()` on unmount. Browsers allow about 16 live WebGL contexts, so forgetting `destroy()` in a router breaks scenes after a few visits.

## Tailwind

Keep `ethereal.css` for the scene, shades and moods and expose its tokens (v4):

```css
@import "tailwindcss";
@import "./ethereal.css";
@theme inline {
  --color-void: var(--eth-void);   --color-deep: var(--eth-deep);
  --color-field: var(--eth-field); --color-light: var(--eth-light);
  --color-hot: var(--eth-hot);     --color-ink: var(--eth-ink);
  --color-quiet: var(--eth-quiet); --font-loud: var(--eth-display);
  --font-swash: var(--eth-swash);  --ease-drift: var(--eth-drift);
}
```

In v3 the same mapping goes in `theme.extend`. Opacity modifiers such as `bg-void/50` need v4. Ignore Tailwind's rounded, shadow and backdrop-blur utilities here.

## SwiftUI

Start from an exported still and let it drift. It is cheap, it looks right on every device, and it matches the web version. This is a starting point, so build and adjust it in the project.

```swift
struct Mood {
    let void, deep, field, light, hot, ink: Color
    static let stillness = Mood(
        void: Color(red: 0.047, green: 0.086, blue: 0.106), deep: Color(red: 0.086, green: 0.220, blue: 0.290),
        field: Color(red: 0.176, green: 0.463, blue: 0.639), light: Color(red: 0.561, green: 0.816, blue: 0.933),
        hot: Color(red: 0.910, green: 0.271, blue: 0.173), ink: Color(red: 0.941, green: 0.933, blue: 0.722))
}

struct EtherealScene: View {
    let image: String
    let mood: Mood
    var still = false
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 30, paused: reduceMotion || still)) { context in
            let t = context.date.timeIntervalSinceReferenceDate
            Image(image).resizable().scaledToFill()
                .scaleEffect(1.08)
                .offset(x: reduceMotion ? 0 : sin(t * 0.13) * 10, y: reduceMotion ? 0 : cos(t * 0.09) * 6)
        }
        .overlay(LinearGradient(colors: [.clear, mood.void.opacity(0.88)], startPoint: .center, endPoint: .bottom))
        .ignoresSafeArea()
        .accessibilityHidden(true)
    }
}
```

- For real smear on iOS 17 and later, port a scene to Metal and apply it with `.colorEffect`. The GLSL carries over almost line by line (`vec2` to `float2`, `mix` stays, `fract` stays, `mod` to `fmod` with care for negatives).
- Loud type: `.font(.custom(...))` with `.tracking(-4)` and `.lineSpacing` below zero is not available, so stack the lines in a `VStack(spacing: -12)`.
- Use Dynamic Type for everything but the loud title: `.custom(_:size:relativeTo:)`.
- Skip `.ultraThinMaterial`. A sheet in `void` belongs here, frosted glass does not.

## React Native and Flutter

Use an exported still, or a short silent loop recorded from the web scene, behind the interface, with a slow translate on the UI thread. For a live scene, `expo-gl` runs the GLSL as it is; Flutter fragment shaders need `#version 460 core`, `FlutterFragCoord()` and uniforms set by index. Port the tokens as constants. Check `AccessibilityInfo.isReduceMotionEnabled()` or `MediaQuery.disableAnimations`.

## Exported stills

```bash
# iPhone background, subject high so the controls can sit low
node <skill>/scripts/export-still.cjs --scene crowd --mood stillness --size 1290x2796 --focus "0.52 0.42" --out bg.png
# social card
node <skill>/scripts/export-still.cjs --scene trails --mood ember --size 1200x630 --focus "0.68 0.6" --out og.jpg
# your own photo, your own mood
node <skill>/scripts/export-still.cjs --photo portrait.jpg --mood thaw --css tokens.css --angle 65 --size 1600x2000 --out hero.jpg
```

`--time` picks a different moment and `--still 1` a calmer one.
