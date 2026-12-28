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
