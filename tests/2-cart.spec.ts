import { expect, journey, test } from './fixtures';
import { words as allWords } from './words';

test(
  'Change the cart',
  journey('cart', 'Totals and free delivery stay right as products are added, changed and removed.'),
  async ({ shop, words }) => {
    await shop.addToCart('cushion');
    await shop.addToCart('cups');
    await expect(shop.total).toHaveText(words.dollars('36.25')); // 12.75 + 18.50 + 5.00 delivery

    await shop.setQuantity('cushion', 3);
    await expect(shop.delivery).toHaveText(words.free); // from 50.00
    await expect(shop.total).toHaveText(words.dollars('56.75')); // 3 × 12.75 + 18.50

    await shop.removeFromCart('cups');
    await expect(shop.cartLine('cups')).toHaveCount(0);
    await expect(shop.total).toHaveText(words.dollars('43.25')); // 3 × 12.75 + 5.00 delivery
  },
);

test(
  'Use a discount code',
  journey('discount', 'A code is taken off once, however often the cart changes.'),
  async ({ page, shop, words }) => {
    await shop.addToCart('lamp');
    await shop.useCode('NOTACODE');
    await expect(page.getByRole('alert')).toHaveText(words.codeNotValid);

    await shop.useCode('WELCOME10');
    await expect(shop.saving).toHaveText(words.dollars('3.90')); // 10% of 39.00
    await expect(shop.total).toHaveText(words.dollars('40.10')); // 39.00 - 3.90 + 5.00 delivery

    await shop.setQuantity('lamp', 2);
    await expect(shop.total).toHaveText(words.dollars('70.20')); // 78.00 - 7.80, free delivery
  },
);

test(
  'Switch language with a full cart',
  journey('language', 'The same page opens in the other language with the cart unchanged.'),
  async ({ page, shop, words, lang }) => {
    const other = lang === 'en' ? 'ar' : 'en';
    await shop.addToCart('blanket');
    await page.getByRole('link', { name: words.otherLanguage }).click();

    await expect(page).toHaveURL(`/${other}/cart`);
    await expect(page.locator('html')).toHaveAttribute('dir', allWords[other].direction);
    await expect(page.getByRole('link', { name: allWords[other].products.blanket })).toBeVisible();
  },
);
