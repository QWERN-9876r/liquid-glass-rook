import { expect } from '@playwright/test'

export async function openStory(page, id) {
  await page.goto('/iframe.html?id=glass-' + id + '&viewMode=story')
  await expect(page.locator('.lg-story')).toBeVisible({ timeout: 15000 })
}
