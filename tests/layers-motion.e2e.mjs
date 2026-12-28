import { expect, test } from '@playwright/test'
import { openStory } from './storybook-page.mjs'

test('carousel draws both refracting edges with live slide positions during a drag', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const prototype = globalThis.WebGL2RenderingContext.prototype
    const uniform = prototype.getUniformLocation
    const write = prototype.uniform4fv
    const trace = new WeakMap()

    prototype.getUniformLocation = function (program, name) {
      const location = uniform.call(this, program, name)

      if (location && name === 'uBox') trace.set(location, this.canvas)

      return location
    }

    prototype.uniform4fv = function (location, values, ...rest) {
      const edge = trace.get(location)

      if (edge?.hasAttribute('data-glass-carousel-glass')) {
        edge.dataset.slideCenters = JSON.stringify(
          Array.from(values).filter((_, index) => index % 4 === 0),
        )
      }

      return write.call(this, location, values, ...rest)
    }
  })
  await openStory(page, 'collections--carousel-bend')

  const frame = page.locator('.lg-carousel-frame')
  const edges = frame.locator('canvas')
  const viewport = frame.locator('.lg-carousel-slides')

  await expect(frame).toHaveAttribute('data-glass-carousel-bent', '')
  await expect(edges).toHaveCount(2)
  await expect(frame).toHaveCSS('--glass-carousel-bend', '32px')
  await expect(frame).toHaveCSS('--glass-carousel-meet', '53px')

  const initial = JSON.parse(await edges.first().getAttribute('data-slide-centers'))
  const box = await viewport.boundingBox()
  const end = await edges.last().boundingBox()
  const x = box.x + box.width * 0.7
  const y = box.y + box.height * 0.5

  expect(end.x + end.width).toBeCloseTo(box.x + box.width, 0)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 90, y, { steps: 6 })
  await expect
    .poll(async () => JSON.parse(await edges.first().getAttribute('data-slide-centers'))[0])
    .toBeLessThan(initial[0] - 70)
  await expect
    .poll(async () => JSON.parse(await edges.last().getAttribute('data-slide-centers'))[0])
    .toBeLessThan(initial[0] - 70)
  await page.mouse.up()
  await page.getByRole('button', { name: 'Next' }).press('Enter')
  await expect(frame.locator('.lg-carousel-row')).toHaveCSS('translate', '-292px')
  await expect
    .poll(async () => JSON.parse(await edges.last().getAttribute('data-slide-centers'))[1])
    .toBeCloseTo(192.453125, 2)
})

test('carousel keeps its slides available when WebGL2 cannot draw the edges', async ({ page }) => {
  await page.addInitScript(() => {
    const prototype = globalThis.HTMLCanvasElement.prototype
    const context = prototype.getContext

    prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : context.call(this, kind, ...args)
    }
  })
  await openStory(page, 'collections--carousel-bend')
  await expect(page.locator('.lg-carousel-frame')).not.toHaveAttribute('data-glass-carousel-bent')
  await expect(page.locator('.lg-carousel-slides')).toHaveCSS('mask-image', 'none')
  await page.getByRole('button', { name: 'Next' }).press('Enter')
  await expect(page.getByRole('group', { name: 'Second' })).toBeVisible()
})

for (const side of ['top', 'bottom']) {
  test(`toast stack folds in 450 ms with the original scale and spacing at the ${side}`, async ({
    page,
  }) => {
    await openStory(
      page,
      side === 'top' ? 'collections--toast-stack' : 'collections--toast-stack-bottom',
    )
    await page.getByRole('button', { name: 'Add long notification' }).click()
    await page.getByRole('button', { name: 'Add short notification' }).click()

    const stack = page.locator('.lg-toaster')
    const front = stack.locator('.lg-toast').first()
    const behind = stack.locator('.lg-toast').nth(1)
    const offset = (locator) =>
      locator.evaluate((element) =>
        Number.parseFloat(globalThis.getComputedStyle(element).translate.split(' ')[1] ?? '0'),
      )
    const finalOffset = side === 'top' ? 10 : 0

    await expect(behind).toHaveCSS('scale', '0.95')
    await front.getByText('Saved').click()
    await expect(stack).toHaveAttribute('data-listed', '')
    await expect(behind).toHaveCSS('scale', '1')

    const openBox = await behind.boundingBox()
    const openOffset = await offset(behind)
    const frontOpenOffset = await offset(front)

    await behind.evaluate((host) => {
      host.addEventListener('transitionrun', function capture(event) {
        if (event.target !== host || event.propertyName !== 'height') return
        host.removeEventListener('transitionrun', capture)

        const transitions = host
          .getAnimations()
          .filter((animation) =>
            ['translate', 'scale', 'height'].includes(animation.transitionProperty),
          )

        for (const transition of transitions) {
          transition.pause()
          transition.currentTime = 100
        }

        const computed = globalThis.getComputedStyle(host)

        host.dataset.foldFrame = JSON.stringify({
          durations: transitions.map((animation) => animation.effect.getTiming().duration),
          height: Number.parseFloat(computed.height),
          scale: Number(computed.scale),
          y: Number.parseFloat(computed.translate.split(' ')[1] ?? '0'),
        })
        for (const transition of transitions) transition.finish()
      })
    })
    await page.getByRole('button', { name: 'Show less' }).click()
    await expect(stack).not.toHaveAttribute('data-listed')
    await expect(behind).toHaveAttribute('data-fold-frame', /duration/)

    const mid = JSON.parse(await behind.getAttribute('data-fold-frame'))

    expect(mid.durations).toEqual(side === 'top' ? [450, 450, 450] : [450, 450])
    expect(mid.scale).toBeCloseTo(0.964118, 5)
    expect(mid.height).toBeLessThan(openBox.height)
    if (side === 'top') {
      expect(mid.y).toBeGreaterThan(finalOffset)
      expect(mid.y).toBeLessThan(openOffset)
    }

    if (side === 'bottom') {
      expect(frontOpenOffset).toBeLessThan(-10)
      await expect.poll(() => offset(front)).toBe(-10)
    }

    await expect(behind).toHaveCSS('scale', '0.95')
    await expect.poll(() => offset(behind)).toBe(finalOffset)
  })
}

for (const [story, result] of [
  ['action-button', 'Saved'],
  ['failed-action', 'Try again'],
]) {
  test(`action label stays clear of the icon after ${result}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openStory(page, 'controls--' + story)

    const button = page.getByRole('button')
    const gap = () =>
      button.evaluate((element) => {
        const label = element.querySelector('.lg-action-text').getBoundingClientRect()
        const icon = element.querySelector('svg').getBoundingClientRect()

        return icon.left - label.right
      })

    await expect.poll(gap).toBeGreaterThanOrEqual(16)
    await button.press('Enter')
    await expect(button).toHaveText(result)
    await expect.poll(gap).toBeGreaterThanOrEqual(result === 'Saved' ? 7 : 16)
  })
}

test('select keeps its arrow at the end and aligned with the caption', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openStory(page, 'controls--select')

  const trigger = page.getByRole('combobox', { name: 'Period' })

  await trigger.click()
  await page.getByRole('option', { name: 'Week' }).click()
  await expect(trigger).toHaveText('Week')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')

  const caption = await trigger.locator('.lg-select-caption').boundingBox()
  const arrow = await trigger.locator('svg').boundingBox()
  const box = await trigger.boundingBox()

  expect(caption.x - box.x).toBeCloseTo(21, 0)
  expect(box.x + box.width - arrow.x - arrow.width).toBeCloseTo(17, 0)
  expect(arrow.y + arrow.height / 2).toBeCloseTo(caption.y + caption.height / 2, 0)
})

test('the glass stays visible across the trigger seam while the dropdown closes', async ({
  page,
}) => {
  await openStory(page, 'overlays--dropdown-menu')

  const panel = page.locator('[data-glass-popup]')
  const trigger = page.getByRole('button', { name: 'Actions' })

  await trigger.click()
  await expect(panel).not.toHaveAttribute('data-glass-off')
  await expect(panel.locator('[role=menu]')).toHaveCSS('opacity', '1')
  await panel.evaluate((element) => {
    const canvas = element.querySelector('canvas')
    const caption = element.querySelector('[data-glass-caption]')

    element.addEventListener('beforetoggle', (event) => {
      if (event.newState !== 'closed') return

      const frames = []

      function record() {
        if (element.matches(':popover-open')) return

        const style = globalThis.getComputedStyle(element)

        if (style.display === 'none') {
          element.dataset.closeFrames = JSON.stringify(frames)

          return
        }

        frames.push({
          opacity: style.opacity,
          height: element.getBoundingClientRect().height,
          clipped: canvas.style.clipPath !== '',
          joined: caption.getBoundingClientRect().width > 0,
        })
        globalThis.requestAnimationFrame(record)
      }

      globalThis.requestAnimationFrame(record)
    })
  })
  await page.getByRole('menuitem', { name: 'Copy' }).click()
  await expect(panel).toHaveAttribute('data-close-frames', /opacity/)

  const frames = JSON.parse(await panel.getAttribute('data-close-frames'))

  expect(frames.length).toBeGreaterThan(1)
  expect(frames.some((frame) => frame.joined)).toBe(true)
  expect(frames.every((frame) => !frame.clipped)).toBe(true)
  expect(frames.every((frame) => frame.opacity === '1' && frame.height > 0)).toBe(true)
  await expect(panel).toBeHidden()
})
