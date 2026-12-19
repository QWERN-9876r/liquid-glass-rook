# Liquid Glass for Rook

[Русский](./README.ru.md)

Liquid Glass UI controls implemented as Rook components. The package reuses the upstream WebGL2 renderer, shaders and page sweep. It also provides CSS glass when WebGL2 is unavailable. The components use browser controls for form participation, keyboard interaction, focus and modal behavior.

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

Control values support Rook bindings such as `bind:value` and `bind:checked`. For asynchronous actions, pass a function that returns the operation's promise. A slide can also be confirmed with the keyboard by moving to the end and pressing Enter.

The Rook props and composition follow Rook's DOM model. For example, `GlassLink` is an anchor, `GlassSelect` wraps a native select, and `GlassDialog` wraps a native dialog. The Storybook fixtures show the Rook APIs for each component.

## Development

From this package directory:

```sh
npm ci
npx playwright install chromium
npm run storybook
npm test
npm run build
```

`npm run storybook:build` writes the static catalog to `dist/storybook`. The tests use that catalog and cover keyboard interactions, form behavior, async state, WebGL drawing and CSS fallback.

The build downloads the renderer from upstream revision `eb79ea775ff7f099145a2731c4468dc756337fbf` and verifies the files before transpiling them. To use a local checkout of the same revision, run `npm run vendor -- /path/to/liquid-glass` once first. The npm package includes the resulting renderer. Consumer builds need no upstream network access.

Based on [Liquid Glass UI by Bilal Abdullah Gürşen](https://github.com/bilalgursen/liquid-glass), distributed under the [MIT license](./LICENSE).
