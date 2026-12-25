import { expect, journey, test } from './fixtures';

test(
  'Buy as a guest',
  journey('buy', 'A customer can go from a product to a confirmed order without an account.'),
  async ({ page, shop, words }) => {
    await shop.addToCart('tray');
    await page.getByRole('link', { name: words.checkout }).click();
    await shop.fillCheckout(words.customer);
    await shop.placeOrder.click();

    await expect(shop.heading).toHaveText(words.thanks);
    await expect(page.getByText(words.products.tray)).toBeVisible();
    await expect(shop.total).toHaveText(words.dollars('20.00')); // 15.00 + 5.00 delivery

    await shop.open('/cart');
    await expect(page.getByText(words.cartEmpty)).toBeVisible();
  },
);

test(
  'Fix mistakes in the checkout form',
  journey('form', 'Each empty or wrong field says what to do, and a corrected form goes through.'),
  async ({ page, shop, words }) => {
    await shop.startCheckout('cushion');
    await shop.placeOrder.click();
    await expect(page.getByLabel(words.name)).toHaveAccessibleErrorMessage(words.needName);
    await expect(page.getByLabel(words.phone)).toHaveAccessibleErrorMessage(words.needPhone);
    await expect(page.getByLabel(words.city)).toHaveAccessibleErrorMessage(words.needCity);
    await expect(page.getByLabel(words.address)).toHaveAccessibleErrorMessage(words.needAddress);

    await shop.fillCheckout({ ...words.customer, phone: words.phoneAsTyped });
    await shop.placeOrder.click();
    await expect(shop.heading).toHaveText(words.thanks);
  },
);

test(
  'Double-click Place order',
  journey('double-click', 'An impatient double-click still creates one order.'),
  async ({ shop, words }) => {
    await shop.startCheckout('candle');
    await shop.fillCheckout(words.customer);
    await shop.placeOrder.dblclick();
    await expect(shop.heading).toHaveText(words.thanks);

    await shop.open('/orders');
    await expect(shop.orders).toHaveCount(1);
  },
);
