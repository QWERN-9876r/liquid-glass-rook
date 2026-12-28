import { expect, test } from '@playwright/test'

const stories = {
  collections: [
    'accordion',
    'carousel',
    'carousel-bend',
    'page-sweep',
    'search',
    'toaster',
    'toast-stack',
    'toast-stack-bottom',
  ],
  controls: [
    'action-button',
    'button-group',
    'checkbox',
    'date-reel',
    'failed-action',
    'input',
    'range-slider',
    'select',
    'slide-to-confirm',
    'slide-to-confirm-states',
    'switch',
    'tabs',
  ],
  overlays: ['alert-dialog', 'dialog', 'dropdown-menu', 'menu', 'popover'],
  surfaces: ['badge', 'button', 'card', 'counter', 'layer', 'popup'],
}

const catalog = Object.entries(stories).flatMap(([group, entries]) =>
  entries.map((entry) => `glass-${group}--${entry}`),
)

const viewports = [
  { name: 'mobile', width: 375 },
  { name: 'tablet', width: 768 },
  { name: 'desktop', width: 1440 },
]

const states = [
  [
    'collections--accordion',
    'expanded',
    async (page) => {
      await page.getByText('Shipping', { exact: true }).click()
      await expect(page.getByText('Orders ship on weekdays.')).toBeVisible()
      await expect
        .poll(() =>
          page
            .locator('[data-open] [data-glass-accordion-panel]')
            .evaluate((panel) => panel.style.height),
        )
        .toBe('')
    },
  ],
  [
    'collections--search',
    'results',
    async (page) => {
      const search = page.getByRole('combobox', { name: 'Search the archive' })

      await search.fill('ada')
      await search.press('ArrowDown')
      await expect(page.getByRole('option', { name: /Ada Lovelace/ })).toHaveAttribute(
        'aria-selected',
        'true',
      )
      await expect(page.locator('.lg-search-host')).not.toHaveAttribute('data-glass-resizing')
    },
  ],
  [
    'collections--toaster',
    'notification',
    async (page) => {
      await page.getByRole('button', { name: 'Show notification' }).click()
      await expect(page.getByRole('status')).toContainText('Saved')
    },
  ],
  [
    'collections--toast-stack',
    'expanded',
    async (page) => {
      await page.getByRole('button', { name: 'Add long notification' }).press('Enter')
      await page.getByRole('button', { name: 'Add short notification' }).press('Enter')

      const front = page.locator('.lg-toast[data-front]')

      await front.getByText('Saved').click()
      await expect(page.locator('.lg-toaster')).toHaveAttribute('data-listed', '')
      await expect(page.getByRole('button', { name: 'Show less' })).toBeVisible()
      await expect(page.locator('.lg-toast-head')).toHaveCSS('opacity', '1')
      await expect(page.locator('.lg-toast-head-row')).toHaveCSS('opacity', '1')
    },
  ],
  [
    'controls--action-button',
    'success',
    async (page) => {
      await page.getByRole('button', { name: 'Save' }).press('Enter')
      await expect(page.locator('.lg-action')).toHaveAttribute('data-state', 'success')
      await expect(page.locator('[data-glass-letter]').last()).toHaveCSS('opacity', '1')
      await expect(page.locator('.lg-action-drop > span')).toHaveCSS('opacity', '1')
    },
  ],
  [
    'controls--failed-action',
    'error',
    async (page) => {
      await page.getByRole('button', { name: 'Save' }).press('Enter')
      await expect(page.getByText('Try again')).toBeVisible()
    },
  ],
  [
    'controls--checkbox',
    'checked',
    async (page) => {
      await page.getByRole('checkbox').press('Space')
      await expect(page.getByRole('checkbox')).toBeChecked()
    },
  ],
  [
    'controls--input',
    'error',
    async (page) => {
      await page.getByRole('button', { name: 'Clear' }).click()
      await expect(page.getByRole('alert')).toHaveText('Enter a name')
    },
  ],
  [
    'controls--range-slider',
    'maximum',
    async (page) => {
      const slider = page.getByRole('slider')

      await slider.press('End')
      await expect(slider).toHaveValue('100')
    },
  ],
  [
    'controls--select',
    'selected',
    async (page) => {
      const trigger = page.getByRole('combobox', { name: 'Period' })

      await trigger.press('Enter')
      await page.getByRole('option', { name: 'Week' }).click()
      await expect(trigger).toHaveText('Week')
      await expect(page.locator('.lg-select .lg-popover')).toBeHidden()
    },
  ],
  [
    'controls--slide-to-confirm',
    'confirmed',
    async (page) => {
      const slider = page.getByRole('slider')

      await slider.press('End')
      await expect(page.getByText('Submissions: 1')).toBeVisible()
      await expect(page.locator('[data-glass-slide=check]')).toHaveCSS('opacity', '1')
      await expect(page.locator('[data-glass-slide=disc]')).toHaveCSS('scale', 'none')
    },
  ],
  [
    'controls--switch',
    'checked',
    async (page) => {
      await page.getByRole('switch').press('Space')
      await expect(page.getByRole('switch')).toBeChecked()
    },
  ],
  [
    'controls--tabs',
    'keyboard-selection',
    async (page) => {
      await page.getByRole('tab', { name: 'Day' }).press('ArrowRight')
      await expect(page.getByRole('tab', { name: 'Week' })).toBeFocused()
      await expect(page.getByRole('tab', { name: 'Week' })).toHaveAttribute('aria-selected', 'true')
    },
  ],
  [
    'overlays--alert-dialog',
    'open',
    async (page) => {
      await page.getByRole('button', { name: 'Edit profile' }).press('Enter')
      await expect(page.getByRole('alertdialog')).toBeVisible()
    },
  ],
  [
    'overlays--dialog',
    'open',
    async (page) => {
      await page.getByRole('button', { name: 'Edit profile' }).press('Enter')
      await expect(page.getByRole('dialog')).toBeVisible()
    },
  ],
  [
    'overlays--dropdown-menu',
    'open',
    async (page) => {
      await page.getByRole('button', { name: 'Actions' }).press('Enter')
      await expect(page.getByRole('menu')).toBeVisible()
    },
  ],
  [
    'overlays--menu',
    'open',
    async (page) => {
      await page.getByRole('button', { name: 'Options' }).press('Enter')
      await expect(page.getByRole('menu')).toBeVisible()
    },
  ],
  [
    'overlays--menu',
    'export-expanded',
    async (page) => {
      await page.getByRole('button', { name: 'Options' }).press('Enter')
      await expect(page.getByRole('menu')).toHaveCSS('opacity', '1')
      await expect(page.getByRole('menuitemcheckbox', { name: 'Grid' })).toBeFocused()
      await page.getByText('Export', { exact: true }).press('Enter')
      await expect(page.getByRole('menuitem', { name: 'PDF' })).toBeVisible()
    },
  ],
  [
    'overlays--popover',
    'open',
    async (page) => {
      await page.getByRole('button', { name: 'Details' }).press('Enter')
      await expect(page.getByRole('heading', { name: 'Delivery' })).toBeVisible()
    },
  ],
  [
    'surfaces--popup',
    'open',
    async (page) => {
      await page.getByRole('button', { name: 'Toggle details' }).click()
      await expect(page.getByText('Additional details')).toBeVisible()
    },
  ],
]

async function open(page, id, width) {
  await page.setViewportSize({ width, height: 520 })
  await page.addInitScript(() => {
    // Keep detail behind the glass without adding a full frame of gradient dithering.
    const backdrop = new globalThis.CSSStyleSheet()

    backdrop.replaceSync(`
      #storybook-root {
        background: repeating-linear-gradient(
          120deg, #dbe1fa 0 42px, #eef2ff 42px 45px, #ccece9 45px 84px
        ) !important;
      }
    `)
    globalThis.document.adoptedStyleSheets = [...globalThis.document.adoptedStyleSheets, backdrop]
  })
  await page.goto(`/iframe.html?id=${id}&viewMode=story`)
  await expect(page.locator('.lg-story')).toBeVisible({ timeout: 30000 })
  await page.evaluate(() => globalThis.document.fonts.ready)
}

async function compare(page, reference, webgl = true) {
  await page.mouse.move(0, 0)
  if (webgl) {
    // Capture the renderer, not its temporary CSS placeholder.
    await expect
      .poll(
        () =>
          page
            .locator('[data-glass-host]:not([data-glass-popup])')
            .evaluateAll((hosts) =>
              hosts
                .filter(
                  (host) =>
                    host.checkVisibility() &&
                    host.getBoundingClientRect().width > 0 &&
                    host.querySelector(':scope > .lg-canvas') &&
                    !host.hasAttribute('data-glass-ready'),
                )
                .map((host) => host.className),
            ),
        { message: 'every visible glass host has painted', timeout: 30000 },
      )
      .toEqual([])

    for (const host of await page
      .locator('.lg-switch-track, .lg-check-control, .lg-range-track')
      .all()) {
      await expect(host).toHaveAttribute('data-glass-control-ready', '')
    }

    for (const list of await page
      .locator(
        '[data-glass-popup]:popover-open [data-glass-list], [data-glass-popup]:popover-open [role=menu], [data-glass-popup]:popover-open [role=listbox]',
      )
      .all()) {
      await expect(list).toHaveCSS('opacity', '1')
    }
  }

  if (await page.locator('.lg-carousel-frame[data-bend]').count()) {
    await expect(
      page
        .locator('[data-glass-carousel-frame], .lg-carousel-frame')
        .filter({ has: page.locator('[data-glass-carousel-glass]') }),
    ).toHaveAttribute('data-glass-carousel-bent', '')
  }

  await expect(page).toHaveScreenshot(reference, {
    animations: 'disabled',
    maxDiffPixels: 60,
    threshold: 0.12,
    timeout: 30000,
  })
}

test('every story in Storybook has visual coverage', async ({ request }) => {
  const response = await request.get('/index.json')

  expect(response.ok()).toBe(true)

  const { entries } = await response.json()
  const published = Object.values(entries)
    .filter((entry) => entry.type === 'story')
    .map((entry) => entry.id)

  expect(catalog.toSorted()).toEqual(published.toSorted())
})

for (const { name, width } of viewports) {
  test.describe(name, () => {
    for (const id of catalog) {
      test(id, async ({ page }) => {
        await open(page, id, width)
        await compare(page, [name, id + '.png'])
      })
    }
  })
}

for (const [story, state, interact] of states) {
  test(`${story} · ${state}`, async ({ page }) => {
    if (
      story.startsWith('overlays--') ||
      story === 'collections--toaster' ||
      story === 'collections--toast-stack' ||
      story === 'controls--select' ||
      story === 'controls--action-button' ||
      story === 'controls--failed-action'
    ) {
      // Capture the resting result without the glass expanding around a press.
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }

    await open(page, `glass-${story}`, 375)
    await interact(page)
    await compare(page, ['states', `${story}-${state}.png`])
  })
}

test('Action Button keeps its label and arrow without WebGL2', async ({ page }) => {
  await page.addInitScript(() => {
    const prototype = globalThis.HTMLCanvasElement.prototype
    const getContext = prototype.getContext

    prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : getContext.call(this, kind, ...args)
    }
  })
  await open(page, 'glass-controls--action-button', 375)
  await expect(page.locator('.lg-action')).not.toHaveAttribute('data-glass-ready')
  await compare(page, ['states', 'action-button-css-fallback.png'], false)
})
