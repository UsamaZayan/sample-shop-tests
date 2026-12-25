import { productById } from './products.mjs';

const PERCENT_OFF = { WELCOME10: 10 };
const DELIVERY = 500;
const FREE_DELIVERY_FROM = 5000;
const MOST_PER_PRODUCT = 20;

export const emptyCart = () => ({ quantities: {}, code: null, timesDiscounted: 0 });

export function setQuantity(cart, id, quantity, bugs) {
  if (!productById[id]?.inStock) return;
  const whole = Math.min(Math.max(Math.trunc(quantity) || 0, 0), MOST_PER_PRODUCT);
  if (whole) cart.quantities[id] = whole;
  else delete cart.quantities[id];
  if (cart.code && bugs.discountStacks) cart.timesDiscounted += 1;
}

export function applyCode(cart, typed) {
  const code = typed.trim().toUpperCase();
  if (!PERCENT_OFF[code]) return false;
  cart.code = code;
  cart.timesDiscounted = 1;
  return true;
}

export function priceCart(cart) {
  const lines = Object.entries(cart.quantities).map(([id, quantity]) => ({
    product: productById[id],
    quantity,
    amount: productById[id].price * quantity,
  }));
  const items = lines.reduce((sum, line) => sum + line.amount, 0);
  let saving = 0;
  for (let time = 0; time < cart.timesDiscounted; time += 1) {
    saving += Math.round(((items - saving) * PERCENT_OFF[cart.code]) / 100);
  }
  const delivery = items >= FREE_DELIVERY_FROM ? 0 : DELIVERY;
  return { lines, code: cart.code, items, saving, delivery, total: items - saving + delivery };
}
