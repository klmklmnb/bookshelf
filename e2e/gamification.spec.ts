import { test, expect } from '@playwright/test';

test('gamification elements visible', async ({ page }) => {
  await page.goto('/');

  // Check XP and streak are visible in the navbar
  await expect(page.getByTestId('nav-xp')).toBeVisible();
  await expect(page.getByTestId('nav-streak')).toBeVisible();
});
