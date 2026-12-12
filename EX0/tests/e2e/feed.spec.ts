import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Fail any test that triggers an uncaught runtime error (e.g. a legacy ReactDOM.render crash)
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (err) => {
    throw new Error(`Uncaught page error: ${err.message}`);
  });
  await page.goto('/');
});

test('renders the evidence feed with seed posts', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1, name: '#JusticeForHimassTanVuu' })).toBeVisible();

  const feed = page.getByRole('region', { name: 'Evidence feed' });
  await expect(feed).toBeVisible();
  await expect(feed.getByRole('article')).toHaveCount(2);

  // Signed-out users see the hint instead of the upload form
  await expect(page.getByText('Sign in to submit community evidence.')).toBeVisible();
});

test('auth dialog is a labelled, keyboard-closable native dialog', async ({ page }) => {
  await page.getByRole('navigation', { name: 'Account' }).getByRole('button', { name: 'Sign in' }).click();

  const dialog = page.getByRole('dialog', { name: 'Sign in' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Email')).toBeVisible(); // <label htmlFor> wiring works
  await expect(dialog.getByLabel('Password')).toBeVisible();

  // Zod rejects a malformed email before any network call
  await dialog.getByLabel('Email').fill('not-an-email');
  await dialog.getByLabel('Password').fill('abcxyz');
  await dialog.getByRole('button', { name: 'Sign in' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Please enter a valid email address');

  // Native <dialog> closes on Escape
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('Like is a toggle button: constant name, state via aria-pressed', async ({ page }) => {
  const firstPost = page.getByRole('article').first();
  const like = firstPost.getByRole('button', { name: /^Like post by/ });

  await expect(like).toHaveAttribute('aria-pressed', 'false');
  await like.click();
  await expect(like).toHaveAttribute('aria-pressed', 'true');
  // WCAG 2.5.3: the accessible name must not change with the toggle state
  await expect(like).toHaveAccessibleName(/^Like post by/);

  // Keyboard activation works too (Space toggles it back)
  await like.focus();
  await page.keyboard.press('Space');
  await expect(like).toHaveAttribute('aria-pressed', 'false');
});

test('page has no WCAG 2.2 A/AA violations (axe-core)', async ({ page }) => {
  await expect(page.getByRole('article').first()).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();

  // Print readable details when the gate fails
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s)`);
  expect(summary, summary.join('\n')).toEqual([]);
});