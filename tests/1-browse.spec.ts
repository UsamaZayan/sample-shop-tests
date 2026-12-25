import { expect, journey, test } from './fixtures';

test(
  'Open a product',
  journey('open', 'Names, prices and page direction are right in each language.'),
  async ({ page, shop, words }) => {
    await shop.open('/');
    await expect(page.locator('html')).toHaveAttribute('dir', words.direction);
    await expect(shop.heading).toHaveText(words.homeHeading);
    await expect(shop.productNames).toHaveText(Object.values(words.products));

    await page.getByRole('link', { name: words.products.teapot }).click();
    await expect(shop.heading).toHaveText(words.products.teapot);
    await expect(page.getByText(words.dollars('24.00'))).toBeVisible();
    await expect(page.getByRole('button', { name: words.addToCart })).toBeEnabled();
  },
);

test(
  'Search for a product',
  journey('search', 'Search finds a product by its full name and the way people really type it.'),
  async ({ page, shop, words }) => {
    await shop.open('/');
    await shop.search(words.products.teapot);
    await expect(shop.productNames).toHaveText([words.products.teapot]);

    await shop.search('zzz');
    await expect(page.getByText(words.noResults('zzz'))).toBeVisible();

    await shop.search(words.teapotAsTyped);
    await expect(shop.productNames).toHaveText([words.products.teapot]);
  },
);

test(
  'Filter and sort',
  journey('filter', 'A category shows only its own products, and sorting puts the cheapest first.'),
  async ({ page, shop, words }) => {
    const { teapot, cups, tray } = words.products;
    await shop.open('/');
    await page.getByRole('link', { name: words.kitchen }).click();
    await expect(shop.productNames).toHaveText([teapot, cups, tray]);

    await page.getByLabel(words.sortBy).selectOption({ label: words.cheapestFirst });
    await expect(shop.productNames).toHaveText([tray, cups, teapot]);
  },
);

test(
  'Try to buy a sold-out product',
  journey('sold-out', 'A sold-out product says so and can’t reach the cart.'),
  async ({ page, shop, words, lang }) => {
    await shop.open('/product/vase');
    await expect(page.getByText(words.outOfStock)).toBeVisible();
    await expect(page.getByRole('button', { name: words.addToCart })).toBeDisabled();

    // The server has to refuse it too, not only the button.
    await page.request.post(`/${lang}/cart/add`, { form: { product: 'vase' } });
    await shop.open('/cart');
    await expect(page.getByText(words.cartEmpty)).toBeVisible();
  },
);
