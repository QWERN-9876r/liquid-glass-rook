# Liquid Glass for Rook

[Русский](./README.ru.md)

Liquid Glass UI controls implemented as Rook components. The package reuses the upstream WebGL2 renderer, shaders, motion controllers and page sweep. It also provides CSS glass when WebGL2 is unavailable. The components use browser controls for form participation, keyboard interaction, focus and modal behavior.

## Install

```sh
npm install liquid-glass-rook
```

This package targets Rook 1.0.1 and later 1.x releases. Use Node 24 or newer to build. Enable markup in your project's `package.json` and add the `rook()` plugin from `rooklang/vite` to your Vite config.

Rook 1.0.1 resolves .rk package imports through TypeScript paths. Add this entry to your project's `tsconfig.json` alongside any existing paths.

```json
{
  "compilerOptions": {
    "paths": {
      "liquid-glass-rook/index.rk": ["./node_modules/liquid-glass-rook/src/index.rk"]
    }
  }
}
```

Import the stylesheet once from your app entry point. Use `--glass-tint` and `--glass-ink` to color tinted surfaces.

```go
import "liquid-glass-rook/styles.css"
import { GlassButton, GlassCard, Switch } from "liquid-glass-rook/index.rk"

comp App() {
    state enabled = false

    return <GlassCard>
        <h2>Notifications</h2>
        <Switch label="Enable notifications" bind:checked={enabled} />
        <GlassButton material="tinted" onClick={enabled = false}>Reset</GlassButton>
    </GlassCard>
}

document.body.append(<App />)
```

## Component catalog

| Use                      | Components                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Actions                  | `GlassButton`, `GlassLink`, `GlassActionButton`, `GlassButtonGroup`, `GlassSlideToConfirm`                       |
| Surfaces and feedback    | `GlassLayer`, `GlassCard`, `GlassBadge`, `GlassCounter`, `GlassToaster`, `GlassToast`                            |
| Form controls            | `Checkbox`, `Switch`, `RangeSlider`, `GlassTabs`, `GlassSelect`, `GlassInput`, `GlassDateReel`, `GlassSearch`    |
| Overlays and collections | `GlassPopup`, `GlassPopover`, `GlassMenu`, `GlassDropdownMenu`, `GlassDialog`, `GlassAccordion`, `GlassCarousel` |
| Page transitions         | `sweepPage`, `sweepFrom`, `warmSweep`, `pullPage`                                                                |

Control values support Rook bindings such as `bind:value` and `bind:checked`. For asynchronous actions, pass a function that returns the operation's promise. Press End to confirm a slide with the keyboard, or hold Space or Enter to glide to the end.

The Rook props and composition follow Rook's DOM model. For example, `GlassLink` is an anchor, `GlassSelect` pairs a glass listbox with a native select for form submission, and `GlassDialog` wraps a native dialog. The Storybook fixtures show the Rook APIs for each component.

Pass `bend` to `GlassCarousel` to enable the original shader at both ends of the horizontal viewport. The slide row remains usable when WebGL2 is unavailable. With multiple notifications, click the pile to expand it and choose **Show less** to fold it. Set `expanded` on `GlassToaster` to keep the list open.

## Development

From this package directory:

```sh
npm ci
npx playwright install chromium webkit
npm run storybook
npm test
npm run build
```

`npm run storybook:build` writes the static catalog to `dist/storybook`. The tests use that catalog and cover keyboard interactions, form behavior, async state, WebGL drawing and CSS fallback. Run `npm test -- --project webkit` to check text selection during dragging and editing in WebKit.

The visual suite compares every story at widths of 375, 768 and 1440 pixels. It also checks states such as open dialogs, search results and completed actions. Reference PNGs are kept in `tests/visual-reference` separately for macOS and Linux. The visual suite uses Playwright's pinned Chromium with software WebGL. Use `npm test -- --project visual` for screenshots only or `npm test -- --project interactions` for interaction tests only.

The interaction suite covers mouse and touch dragging, pointer cancellation, keyboard and focus behavior, duplicate submission prevention, retry after rejection, in-flight spring behavior, reduced motion and the Storybook manager's CSS feature probe. The **Slide to Confirm States** story lets you settle and reject requests manually.

For intentional visual changes, run `npm test -- --project visual --update-snapshots` in the matching environment and review the PNG changes. The Linux references use the `mcr.microsoft.com/playwright:v1.61.1-noble` image. Failed comparisons save the actual, expected and diff images in `dist/test-results`.

The build downloads the renderer and motion sources from upstream revision `eb79ea775ff7f099145a2731c4468dc756337fbf` and verifies the files before transpiling them. To use a local checkout of the same revision, run `npm run vendor -- /path/to/liquid-glass` once first. The npm package includes the resulting JavaScript. Consumer builds need no upstream network access.

Based on [Liquid Glass UI by Bilal Abdullah Gürşen](https://github.com/bilalgursen/liquid-glass), distributed under the [MIT license](./LICENSE).
