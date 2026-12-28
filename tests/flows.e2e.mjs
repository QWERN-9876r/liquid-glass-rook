import { expect, test } from '@playwright/test'
import { openStory } from './storybook-page.mjs'

test('toolbar exposes one tab stop and wraps keyboard focus in both directions', async ({
  page,
}) => {
  await openStory(page, 'controls--button-group')

  const undo = page.getByRole('button', { name: 'Undo' })
  const redo = page.getByRole('button', { name: 'Redo' })

  await page.keyboard.press('Tab')
  await expect(undo).toBeFocused()
  await expect(redo).toHaveAttribute('tabindex', '-1')
  await undo.press('ArrowLeft')
  await expect(redo).toBeFocused()
  await expect(redo).toHaveAttribute('tabindex', '0')
  await redo.press('Home')
  await expect(undo).toBeFocused()
  await undo.press('End')
  await expect(redo).toBeFocused()
})

test('tabs update on click and support Home and End with disabled options', async ({ page }) => {
  await openStory(page, 'controls--tabs')

  const week = page.getByRole('tab', { name: 'Week' })
  const day = page.getByRole('tab', { name: 'Day' })

  await week.click()
  await expect(page.getByText('Period: week')).toBeVisible()
  await week.press('Home')
  await expect(day).toBeFocused()
  await day.press('End')
  await expect(week).toBeFocused()
  await expect(page.getByRole('tab', { name: 'Month' })).toBeDisabled()
})

test('popover closes on Escape or an outside press', async ({ page }) => {
  await openStory(page, 'overlays--popover')

  const trigger = page.getByRole('button', { name: 'Details' })
  const title = page.getByRole('heading', { name: 'Delivery' })

  await trigger.press('Enter')
  await expect(title).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(title).toBeHidden()
  await trigger.click()
  await expect(title).toBeVisible()
  await page.mouse.click(4, 420)
  await expect(title).toBeHidden()
})

test('menu Escape restores trigger focus after keyboard navigation', async ({ page }) => {
  await openStory(page, 'overlays--menu')

  const trigger = page.getByRole('button', { name: 'Options' })

  await trigger.press('Enter')

  const grid = page.getByRole('menuitemcheckbox', { name: 'Grid' })

  await expect(grid).toBeFocused()
  await grid.press('End')
  await expect(page.getByRole('menuitem', { name: 'Reset' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('a standard dialog closes on Escape and restores the trigger', async ({ page }) => {
  await openStory(page, 'overlays--dialog')

  const trigger = page.getByRole('button', { name: 'Edit profile' })

  await trigger.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(page.getByText('Closed', { exact: true })).toBeVisible()
})

test('accordion opens from the keyboard, excludes its sibling and supports previous', async ({
  page,
}) => {
  await openStory(page, 'collections--accordion')

  const shipping = page.getByText('Shipping', { exact: true })
  const returns = page.getByText('Returns', { exact: true })

  await shipping.press('Enter')
  await expect(page.getByText('Orders ship on weekdays.')).toBeVisible()
  await returns.press('Space')
  await expect(page.getByText('Orders ship on weekdays.')).toBeHidden()
  await page.getByRole('button', { name: 'Previous answer' }).click()
  await expect(shipping).toBeFocused()
  await expect(page.getByText('Orders ship on weekdays.')).toBeVisible()
})

test('carousel can navigate in both directions and keeps hidden slides out of the accessibility tree', async ({
  page,
}) => {
  await openStory(page, 'collections--carousel')

  await page.getByRole('button', { name: 'Next' }).press('Enter')
  await expect(page.getByRole('group', { name: 'Second' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'First' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Previous' }).press('Enter')
  await expect(page.getByRole('group', { name: 'First' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Previous' })).toBeDisabled()
})

test('search discards previous results, handles the empty result and closes with Escape', async ({
  page,
}) => {
  await openStory(page, 'collections--search')

  const input = page.getByRole('combobox', { name: 'Search the archive' })

  await input.fill('letter')
  await input.fill('unmatched')
  await expect(page.getByText('No results', { exact: true })).toBeVisible()
  await expect(page.getByRole('option')).toHaveCount(0)
  await input.fill('ada')
  await expect(page.getByRole('option', { name: /Ada Lovelace/ })).toBeVisible()
  await input.press('Escape')
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(input).toBeFocused()
})

test('toaster limits visible entries and dismisses a single notification', async ({ page }) => {
  await openStory(page, 'collections--toaster')

  const trigger = page.getByRole('button', { name: 'Show notification' })

  for (let count = 0; count < 4; count++) await trigger.click()
  await expect(page.getByRole('status')).toHaveCount(3)
  await page.getByRole('button', { name: 'Dismiss' }).first().click()
  await expect(page.getByRole('status')).toHaveCount(3)
  await page.getByRole('button', { name: 'Dismiss' }).first().click()
  await expect(page.getByRole('status')).toHaveCount(2)
})

test('Storybook manager uses a current CSS feature probe', async ({ page }) => {
  const manager = page.waitForResponse((response) =>
    /\/sb-manager-chunks\/runtime-[^/]+\.js$/.test(response.url()),
  )
  const warnings = []

  page.on('console', (message) => {
    if (message.text().includes('position-visibility: anchors-visible'))
      warnings.push(message.text())
  })

  await page.goto('/?path=/story/glass-controls--input')
  await expect(
    page.frameLocator('#storybook-preview-iframe').getByRole('textbox', { name: 'Name' }),
  ).toBeVisible({
    timeout: 15000,
  })

  const response = await manager

  expect(await response.text()).not.toContain('position-visibility: anchors-visible')
  expect(warnings).toEqual([])
})
