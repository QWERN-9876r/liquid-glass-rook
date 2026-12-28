import { expect, test } from '@playwright/test'
import { openStory } from './storybook-page.mjs'

function selectionProperty(browserName) {
  return browserName === 'webkit' ? '-webkit-user-select' : 'user-select'
}

async function recordSelection(page) {
  await page.evaluate(() => {
    globalThis.document.addEventListener('selectionchange', () => {
      if (!globalThis.document.getSelection().isCollapsed)
        globalThis.document.body.dataset.selected = 'true'
    })
  })
}

test('sliding beyond the track never selects the glass or its caption', async ({
  page,
  browserName,
}) => {
  await openStory(page, 'controls--slide-to-confirm')

  const track = page.getByRole('slider')
  const thumb = await page.locator('.lg-confirm-thumb').boundingBox()
  const result = await page.locator('.lg-story-result').boundingBox()

  await recordSelection(page)
  await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + thumb.height / 2)
  await page.mouse.down()
  await page.mouse.move(result.x + result.width - 2, result.y + 10, { steps: 12 })
  await page.mouse.up()
  await expect(page.getByText('Submissions: 1')).toBeVisible()
  await expect(track).toHaveAttribute('aria-valuetext', 'Done')
  await expect(page.locator('body')).not.toHaveAttribute('data-selected')
  await expect(track).toHaveCSS(selectionProperty(browserName), 'none')
})

test('decorative canvases stay out of text selection and input text stays editable', async ({
  page,
  browserName,
}) => {
  await openStory(page, 'controls--input')

  const field = page.getByRole('textbox')

  await field.fill('Rook')
  await field.selectText()
  await expect(field).toHaveJSProperty('selectionEnd', 4)
  await expect(page.locator('.lg-canvas').first()).toHaveCSS(selectionProperty(browserName), 'none')
  await openStory(page, 'controls--switch')
  await expect(page.locator('.lg-control-canvas')).toHaveCSS(selectionProperty(browserName), 'none')
  await openStory(page, 'controls--slide-to-confirm')
  await expect(page.locator('.lg-motion-canvas')).toHaveCSS(selectionProperty(browserName), 'none')
})

test('dragging a switch or date wheel outside the control does not select adjacent text', async ({
  page,
}) => {
  for (const [story, selector] of [
    ['controls--switch', '.lg-switch-track'],
    ['controls--date-reel', '.lg-date-wheel'],
  ]) {
    await openStory(page, story)
    await recordSelection(page)

    const box = await page.locator(selector).first().boundingBox()

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width + 20, box.y + box.height + 40, { steps: 12 })
    await page.mouse.up()
    await expect(page.locator('body')).not.toHaveAttribute('data-selected')
  }
})
