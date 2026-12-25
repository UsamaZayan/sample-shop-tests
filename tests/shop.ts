import { expect, type Locator, type Page } from '@playwright/test';
import type { Lang, Product, Words } from './words';

/** The shop as a customer uses it. The tests go through this, so a page change is fixed in one place. */
export class Shop {
  readonly heading: Locator;
  readonly productNames: Locator;
  readonly saving: Locator;
  readonly delivery: Locator;
  readonly total: Locator;
  readonly orders: Locator;
  readonly placeOrder: Locator;

  constructor(
    private readonly page: Page,
    private readonly lang: Lang,
    private readonly words: Words,
  ) {
    this.heading = page.getByRole('heading', { level: 1 });
    this.productNames = page.getByTestId('product-name');
    this.saving = page.getByTestId('saving');
    this.delivery = page.getByTestId('delivery');
    this.total = page.getByTestId('total');
    this.orders = page.getByTestId('order');
    this.placeOrder = page.getByRole('button', { name: words.placeOrder });
  }

  async open(path: string) {
    await this.page.goto(`/${this.lang}${path}`);
  }

  async search(typed: string) {
    await this.page.getByRole('searchbox', { name: this.words.search }).fill(typed);
    await this.page.getByRole('button', { name: this.words.searchButton }).click();
  }

  /** Adds a product from its own page, which leads to the cart. */
  async addToCart(product: Product) {
    await this.open(`/product/${product}`);
    await this.page.getByRole('button', { name: this.words.addToCart }).click();
    await expect(this.cartLine(product)).toBeVisible();
  }

  cartLine(product: Product) {
    return this.page.getByRole('listitem').filter({ hasText: this.words.products[product] });
  }

  async setQuantity(product: Product, quantity: number) {
    const line = this.cartLine(product);
    await line.getByLabel(this.words.quantity).fill(String(quantity));
    await line.getByRole('button', { name: this.words.update }).click();
  }

  async removeFromCart(product: Product) {
    await this.cartLine(product).getByRole('button', { name: this.words.remove }).click();
  }

  async useCode(code: string) {
    await this.page.getByLabel(this.words.code).fill(code);
    await this.page.getByRole('button', { name: this.words.apply }).click();
  }

  /** Opens the checkout form with a product already in the cart, skipping the pages before it. */
  async startCheckout(product: Product) {
    await this.page.request.post(`/${this.lang}/cart/add`, { form: { product } });
    await this.open('/checkout');
  }

  async fillCheckout({ name, phone, city, address }: Words['customer']) {
    await this.page.getByLabel(this.words.name).fill(name);
    await this.page.getByLabel(this.words.phone).fill(phone);
    await this.page.getByLabel(this.words.city).selectOption({ label: city });
    await this.page.getByLabel(this.words.address).fill(address);
  }
}
