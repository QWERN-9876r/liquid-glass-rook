import { expect, test } from '@playwright/test'
import { openStory } from './storybook-page.mjs'

test('tabs travel through the shared glass lens and settle over the selected tab', async ({
  page,
}) => {
  await openStory(page, 'controls--tabs')

  const container = page.getByRole('tablist')
  const tab = page.getByRole('tab', { name: 'Week' })
  const tracked = await container.evaluateHandle((element) => {
    const seen = new Set()
    const observer = new globalThis.MutationObserver(() => {
      if (element.hasAttribute('data-glass-moving')) seen.add('moving')
      if (element.hasAttribute('data-glass-traveling')) seen.add('traveling')
    })

    observer.observe(element, { attributeFilter: ['data-glass-moving', 'data-glass-traveling'] })

    return { seen, observer }
  })

  await tab.click()
  await expect(tab).toHaveAttribute('aria-selected', 'true')
  await expect
    .poll(() => tracked.evaluate(({ seen }) => [...seen]), { timeout: 5000 })
    .toContain('moving')
  await expect(tab.locator('[data-glass-highlight]')).toHaveCSS('opacity', '1')
  await expect(container).not.toHaveAttribute('data-glass-moving')
  await tracked.evaluate(({ observer }) => observer.disconnect())
})

test('dialog enters on the original overshooting spring and closes on the shorter scale', async ({
  page,
}) => {
  await openStory(page, 'overlays--dialog')

  const dialog = page.locator('dialog')

  await dialog.evaluate((element) => {
    element.addEventListener('transitionrun', function capture(event) {
      if (event.propertyName !== 'scale' || event.target !== element) return
      element.removeEventListener('transitionrun', capture)

      const transition = element
        .getAnimations()
        .find((animation) => animation.transitionProperty === 'scale')

      if (!transition) return
      transition.pause()
      transition.currentTime = 240
      element.dataset.entryScale = globalThis.getComputedStyle(element).scale
      transition.finish()
    })
  })
  await page.getByRole('button', { name: 'Edit profile' }).press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(dialog).toHaveCSS('transition-duration', '0.2s, 0.6s, 0.6s, 0.6s')
  await expect
    .poll(async () => Number(await dialog.getAttribute('data-entry-scale')))
    .toBeGreaterThan(1)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCSS('transition-duration', '0.15s, 0.15s, 0.15s, 0.15s')
  await expect(dialog).toBeHidden()
})

test('a popover lets its contents ride the glass until they settle', async ({ page }) => {
  await openStory(page, 'overlays--popover')

  const panel = page.locator('[data-glass-popup]')
  const trigger = page.getByRole('button', { name: 'Details' })

  await trigger.press('Enter')
  await expect(panel).toBeVisible()
  await expect(panel).not.toHaveAttribute('data-glass-off')
  await expect(panel.locator('[data-glass-list]')).toHaveCSS('opacity', '1')
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(panel).toBeHidden()
})

test('switch uses the upstream canvas and can be dragged in both directions', async ({ page }) => {
  await openStory(page, 'controls--switch')

  const control = page.getByRole('switch')

  await expect(page.locator('.lg-switch-track')).toHaveAttribute('data-glass-control-ready', '')

  const box = await control.boundingBox()
  const y = box.y + box.height / 2

  await page.mouse.move(box.x + 7, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 4, y, { steps: 4 })
  await page.mouse.up()
  await expect(control).toBeChecked()

  await page.mouse.move(box.x + box.width - 4, y)
  await page.mouse.down()
  await page.mouse.move(box.x + 7, y, { steps: 4 })
  await page.mouse.up()
  await expect(control).not.toBeChecked()
})

test('carousel moves the row between slide positions before settling', async ({ page }) => {
  await openStory(page, 'collections--carousel')

  const row = page.locator('.lg-carousel-row')

  await page.getByRole('button', { name: 'Next' }).press('Enter')
  await expect
    .poll(() => row.evaluate((element) => Number.parseFloat(element.style.translate)))
    .toBeLessThan(-5)
  await expect
    .poll(() => row.evaluate((element) => Number.parseFloat(element.style.translate)))
    .toBeGreaterThan(-99)
  await expect(row).toHaveCSS('translate', '-100%')
})
