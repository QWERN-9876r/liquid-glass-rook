import { expect, test } from '@playwright/test'
import { openStory as open } from './storybook-page.mjs'

test('button handles presses, links and disabled state', async ({ page }) => {
  await open(page, 'surfaces--button')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Saved 1 times')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Archived' })).toBeDisabled()
  await expect(page.getByRole('link', { name: 'Details' })).toHaveAttribute('href', '#details')
})

test('card paints pixels using the WebGL renderer', async ({ page }) => {
  await open(page, 'surfaces--card')

  const surface = page.locator('.lg-card')

  await expect(page.getByRole('heading', { name: 'Now playing' })).toBeVisible()
  await expect(surface).toHaveAttribute('data-glass-ready', '', { timeout: 15000 })

  const painted = await surface.locator('canvas').evaluate((canvas) => {
    const context = canvas.getContext('2d')
    const pixel = context.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data

    return pixel[3] > 0
  })

  expect(painted).toBe(true)
})

test('glass keeps its fallback when WebGL2 is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = globalThis.HTMLCanvasElement.prototype.getContext

    globalThis.HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : getContext.call(this, kind, ...args)
    }
  })
  await open(page, 'surfaces--layer')

  const host = page.locator('[data-glass-host]')

  await expect(host).toHaveText('Custom surface')
  await expect(host).not.toHaveAttribute('data-glass-ready')
  await expect(host).toHaveCSS('backdrop-filter', /blur/)
})

test('badge gives its content and counter updates', async ({ page }) => {
  await open(page, 'surfaces--badge')
  await expect(page.locator('.lg-badge')).toHaveText('New')
  await open(page, 'surfaces--counter')
  await expect(page.locator('.t-reel-col')).toHaveCount(1)
  await page.getByRole('button', { name: 'Increase' }).click()
  await expect(
    page.getByRole('status', { name: 'Count' }).locator('.lg-visually-hidden'),
  ).toHaveText('2')
})

test('popup follows its open prop', async ({ page }) => {
  await open(page, 'surfaces--popup')

  const trigger = page.getByRole('button', { name: 'Toggle details' })

  await expect(page.getByText('Additional details')).toBeHidden()
  await trigger.click()
  await expect(page.getByText('Additional details')).toBeVisible()
  await trigger.click()
  await expect(page.getByText('Additional details')).toBeHidden()
})

test('action shows pending and success', async ({ page }) => {
  await open(page, 'controls--action-button')

  const button = page.getByRole('button')

  await button.click()
  await expect(button).toHaveText('Saving…')
  await expect(button.locator('[data-glass-spin]')).toBeVisible()
  await expect(button).toHaveText('Saved')
  await expect(button.locator('[data-glass-draw]')).toBeVisible()
})

test('action exposes an error and can be retried', async ({ page }) => {
  await open(page, 'controls--failed-action')

  const button = page.getByRole('button')

  await button.click()
  await expect(button).toContainText('Try again')
  await button.click()
  await expect(button).toContainText('Saving…')
  await expect(button).toContainText('Try again')
})

test('toolbar moves focus and invokes the chosen action', async ({ page }) => {
  await open(page, 'controls--button-group')

  const toolbar = page.getByRole('toolbar', { name: 'Editor tools' })

  await expect(toolbar.getByRole('separator')).toBeVisible()
  await toolbar.getByRole('button', { name: 'Undo' }).press('ArrowRight')

  const redo = toolbar.getByRole('button', { name: 'Redo' })

  await expect(redo).toBeFocused()
  await redo.press('Enter')
  await expect(page.getByText('Last action: Redo')).toBeVisible()
})

test('tabs bind selection, skip disabled tabs and move the lens', async ({ page }) => {
  await open(page, 'controls--tabs')
  await page.getByRole('tab', { name: 'Day' }).press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Week' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('Period: week')).toBeVisible()
  await expect(
    page.getByRole('tab', { name: 'Week' }).locator('[data-glass-highlight]'),
  ).toBeVisible()
  await page.getByRole('tab', { name: 'Week' }).press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Day' })).toBeFocused()
})

test('range slider uses the native keyboard step', async ({ page }) => {
  await open(page, 'controls--range-slider')
  await page.getByRole('slider', { name: 'Volume' }).press('ArrowRight')
  await expect(page.getByText('Volume: 45%')).toBeVisible()
})

test('switch updates the bound boolean', async ({ page }) => {
  await open(page, 'controls--switch')
  await page.getByRole('switch', { name: 'Notifications' }).press('Space')
  await expect(page.getByText('Notifications on')).toBeVisible()
})

test('checkbox updates the bound boolean', async ({ page }) => {
  await open(page, 'controls--checkbox')
  await expect(page.locator('.lg-check-control canvas')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Include attachments' }).press('Space')
  await expect(page.getByText('Attachments included')).toBeVisible()
})

test('select updates its bound option', async ({ page }) => {
  await open(page, 'controls--select')

  const select = page.getByRole('combobox', { name: 'Period' })

  await select.click()
  await page.getByRole('option', { name: 'Week' }).click()
  await expect(page.getByText('Period: week')).toBeVisible()
})

test('input clears, restores focus and shows its error component', async ({ page }) => {
  await open(page, 'controls--input')

  const name = page.getByRole('textbox', { name: 'Name' })

  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(name).toBeFocused()
  await expect(name).toHaveValue('')
  await expect(page.getByRole('alert')).toHaveText('Enter a name')
  await name.fill('Grace')
  await expect(page.getByRole('alert')).toBeHidden()
  await expect(page.getByText('Name: Grace')).toBeVisible()
})

test('date reel updates the ISO date and honors form bounds', async ({ page }) => {
  await open(page, 'controls--date-reel')

  const control = page.getByLabel('Date', { exact: true }).and(page.locator('input'))

  await page.getByRole('spinbutton', { name: 'Day' }).press('ArrowUp')
  await expect(page.getByText('Date: 2026-12-20')).toBeVisible()
  await control.fill('2026-12-24')
  await expect(page.getByText('Date: 2026-12-24')).toBeVisible()
  await control.fill('2026-11-30')
  expect(await control.evaluate((element) => element.validity.rangeUnderflow)).toBe(true)
})

test('slide confirmation requires travel and accepts a deliberate keyboard action', async ({
  page,
}) => {
  await open(page, 'controls--slide-to-confirm')

  const thumb = page.getByRole('slider', { name: 'Slide to submit' })

  await thumb.press('Enter')
  await expect(page.getByText('Submissions: 0')).toBeVisible()
  await thumb.press('End')
  await expect(page.getByText('Submissions: 1')).toBeVisible()
})

test('popover opens and closes from its content', async ({ page }) => {
  await open(page, 'overlays--popover')
  await page.getByRole('button', { name: 'Details' }).click()
  await expect(page.getByRole('heading', { name: 'Delivery' })).toBeVisible()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Delivery' })).toBeHidden()
})

test('menu moves focus, toggles choices and runs a submenu command', async ({ page }) => {
  await open(page, 'overlays--menu')
  await page.getByRole('button', { name: 'Options' }).click()

  const grid = page.getByRole('menuitemcheckbox', { name: 'Grid' })

  await expect(grid).toBeFocused()
  await grid.press('Enter')
  await expect(grid).toHaveAttribute('aria-checked', 'true')
  await grid.press('ArrowDown')
  await expect(page.getByRole('menuitemradio', { name: 'Light' })).toBeFocused()
  await page.getByRole('menuitemradio', { name: 'Dark' }).click()
  await expect(page.getByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute(
    'aria-checked',
    'true',
  )

  const exportRow = page.getByText('Export', { exact: true })

  await exportRow.press('Enter')
  await expect(exportRow).toBeFocused()
  await expect(page.getByRole('menuitem', { name: 'PDF' })).toBeVisible()
  await expect
    .poll(() =>
      exportRow.evaluate((row) => {
        const panel = row.closest('.lg-menu').getBoundingClientRect()
        const box = row.getBoundingClientRect()
        const style = globalThis.getComputedStyle(row)
        const outline =
          Number.parseFloat(style.outlineWidth) + Number.parseFloat(style.outlineOffset)

        return Math.min(box.left - panel.left, panel.right - box.right) - outline
      }),
    )
    .toBeGreaterThanOrEqual(0)
  await page.getByRole('menuitem', { name: 'PDF' }).click()
  await expect(page.getByRole('menu')).toBeHidden()
  await expect(page.locator('.lg-story-result')).toHaveText('PDF')
})

test('dropdown dispatches a selected command', async ({ page }) => {
  await open(page, 'overlays--dropdown-menu')
  await page.getByRole('button', { name: 'Actions' }).click()
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeDisabled()
  await page.getByRole('menuitem', { name: 'Copy' }).click()
  await expect(page.getByText('Copied')).toBeVisible()
})

test('dialog respects form validation and restores focus', async ({ page }) => {
  await open(page, 'overlays--dialog')

  const trigger = page.getByRole('button', { name: 'Edit profile' })

  await trigger.click()

  const dialog = page.getByRole('dialog')

  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('textbox', { name: 'Name' }).fill('Ada')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('alert dialog requires a decision', async ({ page }) => {
  await open(page, 'overlays--alert-dialog')
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await page.keyboard.press('Escape')

  const dialog = page.getByRole('alertdialog')

  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
})

test('accordion opens, navigates and closes panels', async ({ page }) => {
  await open(page, 'collections--accordion')
  await page.getByText('Shipping', { exact: true }).click()
  await expect(page.getByText('Orders ship on weekdays.')).toBeVisible()
  await page.getByRole('button', { name: 'Next answer' }).click()
  await expect(page.getByText('Orders ship on weekdays.')).toBeHidden()
  await expect(page.getByText('Returns are accepted for 30 days.')).toBeVisible()
  await page.getByRole('button', { name: 'Collapse' }).click()
  await expect(page.getByText('Returns are accepted for 30 days.')).toBeHidden()
})

test('carousel moves and disables the end controls', async ({ page }) => {
  await open(page, 'collections--carousel')
  await expect(page.getByRole('button', { name: 'Previous' })).toBeDisabled()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('Blue hour')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled()
})

test('search combines local and remote results and supports keyboard selection', async ({
  page,
}) => {
  await open(page, 'collections--search')

  const search = page.getByRole('combobox', { name: 'Search the archive' })

  await search.fill('ada')
  await expect(page.getByRole('option', { name: /Ada Lovelace/ })).toBeVisible()
  await search.fill('letter')
  await expect(page.getByRole('option', { name: /Letters/ })).toBeVisible()
  await search.press('ArrowDown')
  await search.press('Enter')
  await expect(page.locator('.lg-story-result')).toHaveText('Letters')
  await expect(page.getByRole('listbox')).toBeHidden()
})

test('toaster announces and dismisses entries', async ({ page }) => {
  await open(page, 'collections--toaster')
  await page.getByRole('button', { name: 'Show notification' }).click()
  await expect(page.getByRole('status')).toContainText('Saved')
  await page.getByRole('button', { name: 'Dismiss' }).click()
  await expect(page.getByRole('status')).toBeHidden()
})

test('page sweep runs the page change under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'collections--page-sweep')
  await page.getByRole('button', { name: 'Change page' }).click()
  await expect(page.getByText('Page 2')).toBeVisible()
})
