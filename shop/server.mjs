// A small shop in English and Arabic for the tests to run against.
// Start it with: node shop/server.mjs [version]   (1.1 by default, 1.0 has the planted bugs)
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { text as readText } from 'node:stream/consumers';
import { setTimeout as wait } from 'node:timers/promises';
import { applyCode, emptyCart, priceCart, setQuantity } from './cart.mjs';
import * as pages from './pages.mjs';
import { plantedBugs } from './planted-bugs.mjs';
import { findProducts, productById } from './products.mjs';
import { cities, text } from './text.mjs';

const version = process.argv[2] ?? '1.1';
const port = Number(process.env.PORT ?? 4810);
const bugs = plantedBugs(version);

// Everything lives in memory, one entry per browser, and is gone when the server stops.
const sessions = new Map();
let lastOrderNumber = 1000;

function sessionFor(request, response) {
  const id = /(?:^|; )session=([\w-]+)/.exec(request.headers.cookie ?? '')?.[1];
  if (sessions.has(id)) return sessions.get(id);
  const newId = randomUUID();
  const session = { carts: {}, orders: [] };
  sessions.set(newId, session);
  response.setHeader('Set-Cookie', `session=${newId}; Path=/; HttpOnly; SameSite=Lax`);
  return session;
}

function cartFor(session, lang) {
  const key = bugs.cartPerLanguage ? lang : 'shared';
  return (session.carts[key] ??= emptyCart());
}

const toLatinDigits = (value) =>
  value.replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

function checkForm(form, t) {
  const phone = (bugs.rejectsArabicDigits ? form.phone : toLatinDigits(form.phone)).replace(/[\s-]/g, '');
  const errors = {};
  if (!form.name.trim()) errors.name = t.needName;
  if (!/^[0-9]{10}$/.test(phone)) errors.phone = t.needPhone;
  if (!cities.some((city) => city.id === form.city)) errors.city = t.needCity;
  if (!form.address.trim()) errors.address = t.needAddress;
  return errors;
}

async function placeOrder(session, lang, form) {
  const errors = checkForm(form, text[lang]);
  if (Object.keys(errors).length) return { status: 422, body: { errors } };

  const cart = cartFor(session, lang);
  let order = bugs.doubleClickOrdersTwice
    ? undefined
    : session.orders.find((placed) => placed.attempt === form.attempt);
  if (!order) {
    const priced = priceCart(cart);
    if (!priced.lines.length) return { status: 409, body: { next: `/${lang}/cart` } };
    order = { ...priced, number: ++lastOrderNumber, attempt: form.attempt };
    session.orders.push(order);
  }

  await wait(400); // a real shop would talk to its warehouse here
  session.carts = {};
  return { status: 201, body: { next: `/${lang}/orders/${order.number}` } };
}

const TYPES = { css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml' };

async function handle(request, response) {
  const url = new URL(request.url, `http://localhost:${port}`);
  const send = (status, body, type = 'text/html') =>
    response.writeHead(status, { 'Content-Type': `${type}; charset=utf-8` }).end(body);
  const goTo = (path) => response.writeHead(303, { Location: path }).end();

  const asset = /^\/assets\/((?:images\/)?[\w-]+\.(css|js|svg))$/.exec(url.pathname);
  if (asset) return send(200, await readFile(new URL(`public/${asset[1]}`, import.meta.url)), TYPES[asset[2]]);

  const [, lang, path] = /^\/(en|ar)(\/.*)$/.exec(url.pathname) ?? [];
  if (!lang) return goTo('/en/');

  const session = sessionFor(request, response);
  const cart = cartFor(session, lang);

  if (request.method === 'POST') {
    const sent = Object.fromEntries(new URLSearchParams(await readText(request)));
    const form = { name: '', phone: '', city: '', address: '', product: '', code: '', ...sent };
    if (path === '/cart/add') {
      setQuantity(cart, form.product, (cart.quantities[form.product] ?? 0) + 1, bugs);
      return goTo(`/${lang}/cart`);
    }
    if (path === '/cart/update') {
      setQuantity(cart, form.product, Number(form.quantity), bugs);
      return goTo(`/${lang}/cart`);
    }
    if (path === '/cart/code') {
      return goTo(`/${lang}/cart${applyCode(cart, form.code) ? '' : '?code=wrong'}`);
    }
    if (path === '/orders') {
      const { status, body } = await placeOrder(session, lang, form);
      return send(status, JSON.stringify(body), 'application/json');
    }
  }

  const priced = priceCart(cart);
  const cartCount = priced.lines.reduce((sum, line) => sum + line.quantity, 0);
  const view = { lang, t: text[lang], url, cartCount, version, bugs };
  const [, section, id] = path.split('/');

  if (path === '/') {
    const get = (name) => url.searchParams.get(name) ?? '';
    const query = { lang, q: get('q'), category: get('category'), sort: get('sort') };
    return send(200, pages.home(view, findProducts(query, bugs), query));
  }
  if (section === 'product' && Object.hasOwn(productById, id)) {
    return send(200, pages.product(view, productById[id]));
  }
  if (path === '/cart') {
    return send(200, pages.cart(view, priced, { wrongCode: url.searchParams.get('code') === 'wrong' }));
  }
  if (path === '/checkout') {
    return cartCount ? send(200, pages.checkout(view, priced, randomUUID())) : goTo(`/${lang}/cart`);
  }
  if (path === '/orders') return send(200, pages.orders(view, session.orders));
  if (section === 'orders') {
    const order = session.orders.find((placed) => String(placed.number) === id);
    if (order) return send(200, pages.order(view, order));
  }
  if (path === '/help') return send(200, pages.help(view));
  return send(404, pages.notFound(view));
}

http
  .createServer((request, response) =>
    handle(request, response).catch((error) => {
      console.error(error);
      if (!response.headersSent) response.writeHead(500);
      response.end();
    }),
  )
  .listen(port, () => console.log(`Sample Shop ${version} is at http://localhost:${port}/en/`));
