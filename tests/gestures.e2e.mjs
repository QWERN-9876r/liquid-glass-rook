import { expect, test } from '@playwright/test'
import { openStory as open } from './storybook-page.mjs'

const slider = (page) => page.getByRole('slider', { name: 'Slide to submit' })
const thumb = (page) => page.locator('.lg-confirm-thumb')
const part = (page, name) => page.locator(`[data-glass-slide="${name}"]`)

async function positions(page) {
  const grip = await thumb(page).boundingBox()
  const track = await slider(page).boundingBox()

  return {
    x: grip.x + grip.width / 2,
    y: grip.y + grip.height / 2,
    travel: track.width - track.height,
  }
}

async function startDrag(page, fraction) {
  const start = await positions(page)

  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + start.travel * fraction, start.y)

  return start
}

test('the thumb stretches, the fill deforms, and a short release rebounds like the reference', async ({
  page,
}) => {
  await open(page, 'controls--slide-to-confirm')

  const start = await startDrag(page, 0.44)

  await expect(part(page, 'bed')).toHaveCSS('clip-path', /^path\(/)
  await expect(part(page, 'fill')).toHaveCSS('clip-path', /^path\(/)
  await expect
    .poll(async () => (await positions(page)).x)
    .toBeGreaterThan(start.x + 0.4 * start.travel)
  await thumb(page).evaluate((element) => {
    const trace = []
    const capture = () => {
      trace.push(Number.parseFloat(element.style.translate))
      if (trace.length < 60) globalThis.requestAnimationFrame(capture)
      else element.dataset.release = JSON.stringify(trace)
    }

    globalThis.window.addEventListener('pointerup', capture, { once: true, capture: true })
  })
  await page.mouse.up()

  await expect(thumb(page)).toHaveAttribute('data-release', /\[/)

  const trace = JSON.parse(await thumb(page).getAttribute('data-release'))

  expect(trace[0]).toBeGreaterThan(start.travel * 0.4)
  expect(trace.some((x) => x > start.travel * 0.1 && x < start.travel * 0.35)).toBe(true)
  expect(Math.min(...trace)).toBeLessThan(-0.3)
  await expect.poll(async () => Math.abs((await positions(page)).x - start.x)).toBeLessThan(1)
  await expect(page.getByText('Submissions: 0')).toBeVisible()
})

test('dragging to the end submits before release and morphs the pending spinner to a check', async ({
  page,
}) => {
  await open(page, 'controls--slide-to-confirm-states')

  const start = await positions(page)

  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + start.travel + 8, start.y + 55, { steps: 8 })
  await expect(slider(page)).toHaveAttribute('aria-busy', 'true')
  await expect(page.getByText('Attempts: 1')).toBeVisible()
  await page.mouse.up()
  await expect(part(page, 'spinner')).toHaveCSS('opacity', '1')
  await expect.poll(async () => (await part(page, 'track').boundingBox()).width).toBeLessThan(65)
  await page.getByRole('button', { name: 'Resolve request' }).click()
  await expect(page.getByText('Submissions: 1')).toBeVisible()
  await expect(slider(page)).toHaveAttribute('aria-valuetext', 'Done')
  await expect(part(page, 'check')).toHaveCSS('opacity', '1')
  await expect(part(page, 'check').locator('path')).toHaveAttribute(
    'd',
    'M4.5 12.75L10.5 18.75L19.5 5.25',
  )
  await expect
    .poll(async () => (await positions(page)).x)
    .toBeGreaterThan(start.x + start.travel - 2)
  await expect(page.getByText('Attempts: 1')).toBeVisible()
})

test('a short release can be interrupted by a new drag', async ({ page }) => {
  await open(page, 'controls--slide-to-confirm')

  const start = await startDrag(page, 0.4)

  await expect
    .poll(async () => (await positions(page)).x)
    .toBeGreaterThan(start.x + start.travel * 0.34)

  // Grab the animated thumb on the next frame, without racing a Playwright round trip.
  await thumb(page).evaluate((element) => {
    globalThis.window.addEventListener(
      'pointerup',
      () => {
        globalThis.requestAnimationFrame(() => {
          const { x, y, width, height } = element.getBoundingClientRect()
          const input = {
            bubbles: true,
            clientX: x + width / 2,
            clientY: y + height / 2,
            pointerId: 99,
          }

          element.dispatchEvent(new globalThis.PointerEvent('pointerdown', input))
          element.dispatchEvent(
            new globalThis.PointerEvent('pointermove', { ...input, clientX: input.clientX - 20 }),
          )
          element.dataset.regrabbed = String(element.parentElement.style.cursor === 'grabbing')
        })
      },
      { once: true },
    )
  })
  await page.mouse.up()
  await expect(thumb(page)).toHaveAttribute('data-regrabbed', 'true')
  await expect(page.getByText('Submissions: 0')).toBeVisible()
})

test('rejection opens the track before returning the thumb, then keyboard retry works', async ({
  page,
}) => {
  await open(page, 'controls--slide-to-confirm-states')

  const start = await positions(page)
  const grip = slider(page)

  await grip.press('End')
  await expect(part(page, 'spinner')).toHaveCSS('opacity', '1')
  await page.getByRole('button', { name: 'Reject request' }).click()
  await expect(grip).toHaveAttribute('aria-valuetext', 'Try again')
  await expect.poll(async () => Math.abs((await positions(page)).x - start.x)).toBeLessThan(2)

  await grip.press('ArrowRight')
  await expect(grip).toHaveAttribute('aria-valuenow', '10')
  await grip.press('Home')
  await expect(grip).toHaveAttribute('aria-valuenow', '0')
  await expect(page.getByText('Attempts: 1')).toBeVisible()

  await grip.focus()
  await page.keyboard.down('Space')
  await expect(page.getByText('Attempts: 2')).toBeVisible()
  await page.keyboard.up('Space')
  await page.getByRole('button', { name: 'Resolve request' }).click()
  await expect(page.getByText('Submissions: 1')).toBeVisible()
})

test('disabled slider ignores a drag', async ({ page }) => {
  await open(page, 'controls--slide-to-confirm-states')
  await page.getByRole('checkbox', { name: 'Disable slider' }).check()
  await expect(slider(page)).toBeDisabled()

  await startDrag(page, 1)
  await page.mouse.up()
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '0')
  await expect(page.getByText('Attempts: 0')).toBeVisible()
})

test('reduced motion moves the grip without deformation and keeps confirmation usable', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'controls--slide-to-confirm')

  const start = await positions(page)

  await slider(page).press('End')
  await expect
    .poll(async () => (await positions(page)).x)
    .toBeGreaterThan(start.x + start.travel - 2)
  await expect(part(page, 'disc')).toHaveCSS('scale', 'none')
  await expect(page.getByText('Submissions: 1')).toBeVisible()
})

test.describe('touch', () => {
  test.use({ hasTouch: true })

  test('cancelled touch returns the grip and a subsequent swipe submits', async ({
    page,
    context,
  }) => {
    await open(page, 'controls--slide-to-confirm-states')

    const start = await positions(page)
    const touch = await context.newCDPSession(page)

    for (const [end, fraction] of [
      ['touchCancel', 0.43],
      ['touchEnd', 1.03],
    ]) {
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: start.x, y: start.y }],
      })
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: start.x + start.travel * fraction, y: start.y }],
      })
      await expect
        .poll(async () => (await positions(page)).x)
        .toBeGreaterThan(start.x + start.travel * (fraction - 0.15))
      await touch.send('Input.dispatchTouchEvent', { type: end, touchPoints: [] })
      if (end === 'touchCancel') {
        await expect(page.getByText('Attempts: 0')).toBeVisible()
        await expect.poll(async () => Math.abs((await positions(page)).x - start.x)).toBeLessThan(2)
      }
    }

    await expect(slider(page)).toHaveAttribute('aria-busy', 'true')
    await expect(page.getByText('Attempts: 1')).toBeVisible()
    await page.getByRole('button', { name: 'Resolve request' }).press('Enter')
    await expect(page.getByText('Submissions: 1')).toBeVisible()
  })
})

test('field retains its width and the clear affordance while typing, clearing, and retyping', async ({
  page,
}) => {
  await open(page, 'controls--input')

  const field = page.getByRole('textbox', { name: 'Name' })
  const clear = page.getByRole('button', { name: 'Clear' })
  const initial = await field.boundingBox()
  const surface = await page.locator('.lg-field-surface').boundingBox()
  const icon = await clear.boundingBox()

  expect(icon.x + icon.width).toBeLessThan(surface.x + surface.width)
  expect(Math.abs(icon.y + icon.height / 2 - (surface.y + surface.height / 2))).toBeLessThan(2)
  await field.fill('Dmitriy')
  await field.press('Tab')
  await expect(clear).toBeFocused()
  await clear.press('Enter')
  await expect(field).toBeFocused()
  await expect(field).toHaveValue('')
  await expect(clear).toHaveCount(0)
  expect((await field.boundingBox()).width).toBeCloseTo(initial.width, 0)
  await field.pressSequentially('Grace')
  await expect(clear).toBeEnabled()
  expect((await field.boundingBox()).width).toBeCloseTo(initial.width, 0)
})

test('range slider moves its glass thumb when dragged', async ({ page }) => {
  await open(page, 'controls--range-slider')

  const slider = page.getByRole('slider')
  const initial = await page.locator('.lg-range-glass').boundingBox()
  const track = await slider.boundingBox()
  const y = track.y + track.height / 2

  await page.mouse.move(initial.x + initial.width / 2, y)
  await page.mouse.down()
  await page.mouse.move(track.x + track.width, y, { steps: 5 })
  await page.mouse.up()
  await expect(slider).toHaveValue('100')
  expect((await page.locator('.lg-range-glass').boundingBox()).x).toBeGreaterThan(initial.x)
})

test('date segment responds to a pointer drag and stops at its upper bound', async ({ page }) => {
  await open(page, 'controls--date-reel')

  const day = page.getByRole('spinbutton', { name: 'Day' })
  const box = await day.boundingBox()
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2

  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y - 42, { steps: 4 })
  await page.waitForTimeout(70)
  await page.mouse.up()
  await expect(page.getByText('Date: 2026-12-20')).toBeVisible()

  await page.getByLabel('Date', { exact: true }).and(page.locator('input')).fill('2027-01-31')
  await day.press('ArrowUp')
  await expect(page.getByText('Date: 2027-01-31')).toBeVisible()
})
