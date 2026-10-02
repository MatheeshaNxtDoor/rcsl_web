# Gradients & Progressive Blur Overlays

How to add gradient overlays and progressive (smoothly increasing) blur to
background images in this project, like the one on the home page hero.

**Use the ready-made component** — `src/components/GradientImage.tsx` wraps
everything below (image + progressive blur + gradient tint) into one element
with 8 direction variants:

```tsx
import GradientImage from "@/components/GradientImage";

<div className="section relative">
  <div className="content-wrapper relative z-10 ..."> ...text... </div>
  <GradientImage
    src="/images/hero/hero-image-back.jpeg"
    alt="Hero Background"
    direction="top"   // gradient & blur START at this edge: full black + 10px blur there,
                      // fading to transparent + 0px blur at the opposite edge
    priority          // optional, forwarded to next/image
  />
</div>
```

`direction` accepts: `"top"`, `"top-right"`, `"right"`, `"bottom-right"`,
`"bottom"`, `"bottom-left"`, `"left"`, `"top-left"` (default: `"top"`).
The parent must be positioned (`relative`/`absolute`); the component fills it
at `z-0`. Extra classes can be passed via `className`.

The rest of this document explains the underlying technique for custom cases.

---

## 1. Simple Gradient Overlay

A gradient overlay is an absolutely-positioned layer placed **on top of the
image, below the content**.

### Structure

```tsx
<div className="absolute top-0 left-0 w-full h-full z-0">
  <Image src="/images/hero/hero-image-back.jpeg" alt="Hero Background" fill className="object-cover" />
  {/* Gradient overlay: #000000 at 100% opacity (top) -> 0% opacity (bottom) */}
  <div className="absolute inset-0 bg-linear-to-b from-black to-transparent"></div>
</div>
```

### How it works

| Utility | Meaning |
|---|---|
| `absolute inset-0` | Stretch the layer over the whole parent (parent must be `relative`/positioned). |
| `bg-linear-to-b` | Linear gradient, direction **top -> bottom** (Tailwind v4 syntax). |
| `from-black` | Start color at 0%: `#000000` at 100% opacity. |
| `to-transparent` | End color at 100%: fully transparent. |

### Common variations

```tsx
// Bottom -> top (dark at bottom, clear at top)
<div className="absolute inset-0 bg-linear-to-t from-black to-transparent"></div>

// Left -> right
<div className="absolute inset-0 bg-linear-to-r from-black to-transparent"></div>

// Custom color + explicit opacity stops
<div className="absolute inset-0 bg-linear-to-b from-[#601B59]/80 via-black/40 to-transparent"></div>

// Three stops with positions (0% / 50% / 100%)
<div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,1)_0%,rgba(0,0,0,0.4)_50%,rgba(0,0,0,0)_100%)]"></div>
```

Use the arbitrary-value form (`bg-[linear-gradient(...)]`) when you need exact
stops, angles (e.g. `135deg`), or `rgba()` alpha values that named utilities
can't express.

---

## 2. Progressive Blur

CSS `backdrop-filter` can only apply **one uniform blur** to an element. A
"progressive" blur (0px at one edge, growing to Npx at the other) is built by
**stacking multiple blurred layers**, each revealed by a mask only near the
strong-blur edge. The blurs then accumulate smoothly.

The home hero uses: **0px at the bottom -> 10px at the top**.

### Markup

```tsx
<div className="progressive-blur">
  <div></div>
  <div></div>
  <div></div>
  <div></div>
</div>
```

Place it between the image and the gradient/content:

```tsx
<Image ... fill className="object-cover" />
<div className="progressive-blur"> ... </div>          {/* blur layer */}
<div className="absolute inset-0 bg-linear-to-b from-black to-transparent"></div>  {/* tint on top */}
```

### CSS (in `src/app/globals.css`)

```css
.progressive-blur {
  position: absolute;
  inset: 0;
  pointer-events: none;   /* never block clicks */
}

.progressive-blur > div {
  position: absolute;
  inset: 0;
}

/* Each layer: more blur, revealed closer to the target edge by its mask.
   black = layer visible, transparent = layer hidden.
   --blur-direction steers the edge (set by GradientImage; defaults to "to top"). */
.progressive-blur > div:nth-child(1) {
  backdrop-filter: blur(1px);
  mask-image: linear-gradient(var(--blur-direction, to top), transparent 0%, black 100%);
}
.progressive-blur > div:nth-child(2) {
  backdrop-filter: blur(2px);
  mask-image: linear-gradient(var(--blur-direction, to top), transparent 25%, black 100%);
}
.progressive-blur > div:nth-child(3) {
  backdrop-filter: blur(3px);
  mask-image: linear-gradient(var(--blur-direction, to top), transparent 50%, black 100%);
}
.progressive-blur > div:nth-child(4) {
  backdrop-filter: blur(4px);
  mask-image: linear-gradient(var(--blur-direction, to top), transparent 75%, black 100%);
}
```

(`-webkit-backdrop-filter` and `-webkit-mask-image` prefixes are included in
`globals.css` for Safari.)

### Tuning

| Want | Change |
|---|---|
| Blur grows toward a different edge | Set `--blur-direction` on the container (e.g. `style={{ "--blur-direction": "to bottom right" }}`) — or use `GradientImage`'s `direction` prop. |
| **Stronger** max blur | Increase the per-layer `blur()` values so they sum to the target (e.g. 2/4/6/8 = 20px at the edge). |
| **Smoother** transition | Add more layers (5-6) with smaller steps and tighter mask offsets. |
| Blur over only part of the image | Shrink the mask ranges (e.g. keep the bottom 50% fully transparent in all masks). |

Why the layer math works: `backdrop-filter` blurs everything painted **below**
the layer, including earlier blur layers. At the top edge all four layers are
fully visible, so the effective blur is 1 + 2 + 3 + 4 = **10px**; at the bottom
edge every mask is transparent, so the blur is **0px**.

---

## 3. Stacking order checklist

1. Parent container is positioned (`relative` or `absolute`).
2. Order inside the parent: **image -> progressive blur -> gradient tint**.
3. Text/content sits in a sibling with a higher `z-index` (e.g. `z-10` vs `z-0`).
4. Overlay layers get `pointer-events: none` if anything beneath them is interactive.
