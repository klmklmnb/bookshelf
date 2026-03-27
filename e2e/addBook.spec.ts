import { test, expect } from '@playwright/test';

const mockBook = {
  title: 'The Great Gatsby',
  author_name: ['F. Scott Fitzgerald'],
  cover_i: 12345,
  isbn: ['9780743273565'],
};

const mockOpenLibraryResponse = {
  docs: [mockBook],
  numFound: 1,
};

test('three shelves present', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('shelf-want_to_read')).toBeVisible();
  await expect(page.getByTestId('shelf-reading')).toBeVisible();
  await expect(page.getByTestId('shelf-read')).toBeVisible();
});

test('opens add book modal', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('add-book-button').click();
  await expect(page.getByTestId('add-book-modal')).toBeVisible();
});

test('searches for a book', async ({ page }) => {
  await page.route('**/openlibrary.org/search.json**', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockOpenLibraryResponse),
    });
  });

  await page.goto('/');
  await page.getByTestId('add-book-button').click();
  await expect(page.getByTestId('add-book-modal')).toBeVisible();

  // Type in search box
  const searchInput = page.getByPlaceholder('Search by title or author…');
  await searchInput.fill('Gatsby');

  // Wait for search results
  await expect(page.getByTestId('search-result-item').first()).toBeVisible({
    timeout: 5000,
  });
});

test('adds a book and persists', async ({ page }) => {
  await page.route('**/openlibrary.org/search.json**', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockOpenLibraryResponse),
    });
  });

  await page.goto('/');
  await page.getByTestId('add-book-button').click();
  await expect(page.getByTestId('add-book-modal')).toBeVisible();

  // Type in search
  const searchInput = page.getByPlaceholder('Search by title or author…');
  await searchInput.fill('Gatsby');

  // Wait for result and click it
  await page.getByTestId('search-result-item').first().click();

  // Save the book
  await page.getByRole('button', { name: 'Save' }).click();

  // Book should appear in want_to_read shelf
  await expect(page.getByTestId('shelf-want_to_read')).toContainText('The Great Gatsby');

  // Reload and check persistence
  await page.reload();
  await expect(page.getByTestId('shelf-want_to_read')).toContainText('The Great Gatsby');
});

test('deletes a book', async ({ page }) => {
  await page.route('**/openlibrary.org/search.json**', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockOpenLibraryResponse),
    });
  });

  await page.goto('/');

  // Add a book first
  await page.getByTestId('add-book-button').click();
  const searchInput = page.getByPlaceholder('Search by title or author…');
  await searchInput.fill('Gatsby');
  await page.getByTestId('search-result-item').first().click();
  await page.getByRole('button', { name: 'Save' }).click();

  // Verify book was added
  await expect(page.getByTestId('shelf-want_to_read')).toContainText('The Great Gatsby');

  // Click on book to open detail
  const bookCard = page.locator('[data-testid^="book-card-"]').first();
  await bookCard.click();

  // Click delete
  await expect(page.getByTestId('book-detail')).toBeVisible();
  await page.getByTestId('delete-button').click();

  // Confirm dialog should appear
  await expect(page.getByTestId('confirm-dialog')).toBeVisible();

  // Confirm delete
  await page.getByTestId('confirm-delete').click();

  // Book should be removed
  await expect(page.locator('[data-testid^="book-card-"]')).toHaveCount(0);
});
