// The shop's pages, as HTML. `view` carries the language, its words and the current address.
import { cities, money } from './text.mjs';

const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

const picture = (product) =>
  `<span class="picture" style="background:${product.colour}"><img src="/assets/images/${product.id}.svg" alt="" width="160" height="160"></span>`;

function layout(view, title, body, { help = true } = {}) {
  const { lang, t, url, cartCount, version, bugs } = view;
  const other = lang === 'en' ? 'ar' : 'en';
  const samePage = url.pathname.replace(/^\/\w\w/, `/${other}`) + url.search;
  return `<!doctype html>
<html lang="${lang}" dir="${t.dir}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} · ${t.shopName}</title>
  <link rel="icon" href="/assets/images/teapot.svg">
  <link rel="stylesheet" href="/assets/style.css">
</head>
<body>
  <header>
    <a class="brand" href="/${lang}/">${t.shopName}</a>
    <nav>
      <a href="/${lang}/orders">${t.yourOrders}</a>
      <a href="/${lang}/cart">${t.cart}${cartCount ? ` <b class="count">${cartCount}</b>` : ''}</a>
      <a href="${esc(samePage)}" lang="${other}" hreflang="${other}">${t.otherLanguage}</a>
    </nav>
  </header>
  <main>${body}</main>
  <footer>${t.footer(version)}</footer>
  ${help ? `<a class="help${bugs.helpStaysLeft ? ' stays-left' : ''}" href="/${lang}/help">${t.help}</a>` : ''}
</body>
</html>`;
}

export function home(view, found, { q, category, sort }) {
  const { lang, t } = view;
  const option = (value, label) =>
    `<option value="${value}"${value === sort ? ' selected' : ''}>${label}</option>`;
  const categoryLink = (id, label) =>
    `<a href="/${lang}/${id ? `?category=${id}` : ''}"${id === category ? ' aria-current="page"' : ''}>${label}</a>`;

  return layout(
    view,
    t.homeHeading,
    `<h1>${t.homeHeading}</h1>
    <form class="search" role="search">
      <input type="search" name="q" value="${esc(q)}" aria-label="${t.search}" placeholder="${t.search}">
      <button>${t.searchButton}</button>
    </form>
    <div class="filters">
      <nav aria-label="${t.categories}">
        ${categoryLink('', t.all)}${categoryLink('kitchen', t.kitchen)}${categoryLink('living', t.living)}
      </nav>
      <form>
        <input type="hidden" name="q" value="${esc(q)}">
        <input type="hidden" name="category" value="${esc(category)}">
        <label>${t.sortBy}
          <select name="sort" onchange="this.form.submit()">
            ${option('', t.sortFeatured)}${option('low', t.sortLow)}${option('high', t.sortHigh)}
          </select>
        </label>
      </form>
    </div>
    ${found.length ? '' : `<p class="empty">${esc(t.noResults(q))}</p>`}
    <ul class="products">
      ${found
        .map(
          (product) => `<li><a href="/${lang}/product/${product.id}">
            ${picture(product)}
            <span class="name" data-testid="product-name">${product.name[lang]}</span>
            <span class="price">${money(product.price, lang)}</span>
            ${product.inStock ? '' : `<span class="sold-out">${t.outOfStock}</span>`}
          </a></li>`,
        )
        .join('')}
    </ul>`,
  );
}

export function product(view, item) {
  const { lang, t } = view;
  return layout(
    view,
    item.name[lang],
    `<article class="product">
      ${picture(item)}
      <div>
        <h1>${item.name[lang]}</h1>
        <p class="price">${money(item.price, lang)}</p>
        <p>${item.about[lang]}</p>
        ${item.inStock ? '' : `<p class="sold-out">${t.outOfStock}</p>`}
        <form method="post" action="/${lang}/cart/add">
          <input type="hidden" name="product" value="${item.id}">
          <button${item.inStock ? '' : ' disabled'}>${t.addToCart}</button>
        </form>
      </div>
    </article>`,
  );
}

const amounts = ({ lang, t }, priced) => `<dl>
  <div><dt>${t.items}</dt><dd>${money(priced.items, lang)}</dd></div>
  ${priced.saving ? `<div class="saving"><dt>${t.saving}</dt><dd data-testid="saving">${money(priced.saving, lang)}</dd></div>` : ''}
  <div><dt>${t.delivery}</dt><dd data-testid="delivery">${priced.delivery ? money(priced.delivery, lang) : t.free}</dd></div>
</dl>`;

const total = ({ lang, t }, priced) =>
  `<p class="total">${t.total} <strong data-testid="total">${money(priced.total, lang)}</strong></p>`;

const nothingYet = ({ lang, t }, message) =>
  `<p class="empty">${message}</p><p><a class="button" href="/${lang}/">${t.keepShopping}</a></p>`;

export function cart(view, priced, { wrongCode = false } = {}) {
  const { lang, t } = view;
  if (!priced.lines.length) {
    return layout(view, t.cart, `<h1>${t.cart}</h1>${nothingYet(view, t.cartEmpty)}`);
  }
  const line = ({ product, quantity, amount }) => `<li>
    ${picture(product)}
    <div class="what">
      <p>
        <a class="name" href="/${lang}/product/${product.id}">${product.name[lang]}</a>
        <span class="price">${money(amount, lang)}</span>
      </p>
      <form method="post" action="/${lang}/cart/update">
        <input type="hidden" name="product" value="${product.id}">
        <label>${t.quantity} <input type="number" name="quantity" value="${quantity}" min="1" max="20"></label>
        <button class="quiet">${t.update}</button>
      </form>
      <form method="post" action="/${lang}/cart/update">
        <input type="hidden" name="product" value="${product.id}">
        <input type="hidden" name="quantity" value="0">
        <button class="quiet">${t.remove}</button>
      </form>
    </div>
  </li>`;

  return layout(
    view,
    t.cart,
    `<h1>${t.cart}</h1>
    <div class="columns has-pay-bar">
      <ul class="lines">${priced.lines.map(line).join('')}</ul>
      <section class="summary">
        <form class="code" method="post" action="/${lang}/cart/code">
          <label for="code">${t.code}</label>
          <input id="code" name="code" autocomplete="off">
          <button class="quiet">${t.apply}</button>
          ${wrongCode ? `<p class="error" role="alert">${t.codeNotValid}</p>` : ''}
          ${priced.code && !wrongCode ? `<p class="applied">${t.codeApplied(priced.code)}</p>` : ''}
        </form>
        ${amounts(view, priced)}
        <div class="pay-bar">
          ${total(view, priced)}
          <a class="button" href="/${lang}/checkout">${t.checkout}</a>
        </div>
      </section>
    </div>`,
  );
}

export function checkout(view, priced, attempt) {
  const { lang, t } = view;
  const field = (name, label, control) => `<div class="field">
    <label for="${name}">${label}</label>
    ${control}
    <p class="error" id="${name}-error"></p>
  </div>`;
  const input = (name, extra) =>
    `<input id="${name}" name="${name}" aria-errormessage="${name}-error" ${extra}>`;

  return layout(
    view,
    t.checkout,
    `<h1>${t.checkout}</h1>
    <div class="columns">
      <form class="checkout" method="post" action="/${lang}/orders" novalidate>
        <input type="hidden" name="attempt" value="${attempt}">
        ${field('name', t.name, input('name', 'autocomplete="name"'))}
        ${field('phone', t.phone, input('phone', 'type="tel" autocomplete="tel"'))}
        ${field(
          'city',
          t.city,
          `<select id="city" name="city" aria-errormessage="city-error">
            <option value="">${t.chooseCity}</option>
            ${cities.map((city) => `<option value="${city.id}">${city[lang]}</option>`).join('')}
          </select>`,
        )}
        ${field('address', t.address, input('address', 'autocomplete="street-address"'))}
        <p>${t.payOnDelivery}</p>
        <button>${t.placeOrder}</button>
      </form>
      <section class="summary">${amounts(view, priced)}${total(view, priced)}</section>
    </div>
    <script src="/assets/checkout.js"></script>`,
    { help: false },
  );
}

export function order(view, placed) {
  const { lang, t } = view;
  return layout(
    view,
    t.thanks,
    `<h1>${t.thanks}</h1>
    <p>${t.orderNumber} <strong data-testid="order-number">${placed.number}</strong></p>
    <ul class="ordered">
      ${placed.lines.map((line) => `<li>${line.product.name[lang]} × ${line.quantity}</li>`).join('')}
    </ul>
    ${total(view, placed)}
    <p><a class="button" href="/${lang}/">${t.keepShopping}</a></p>`,
  );
}

export function orders(view, placed) {
  const { lang, t } = view;
  const list = placed
    .map(
      (one) => `<li data-testid="order">
        <a href="/${lang}/orders/${one.number}">${t.orderNumber} ${one.number}</a>
        <span>${one.lines.map((line) => `${line.product.name[lang]} × ${line.quantity}`).join(lang === 'ar' ? '، ' : ', ')}</span>
        <span class="price">${money(one.total, lang)}</span>
      </li>`,
    )
    .join('');
  return layout(
    view,
    t.yourOrders,
    `<h1>${t.yourOrders}</h1>${placed.length ? `<ul class="orders">${list}</ul>` : nothingYet(view, t.noOrders)}`,
  );
}

export function help(view) {
  const { t } = view;
  return layout(
    view,
    t.help,
    `<h1>${t.help}</h1><ul>${t.helpAnswers.map((answer) => `<li>${answer}</li>`).join('')}</ul>`,
    { help: false },
  );
}

export function notFound(view) {
  const { t } = view;
  return layout(view, t.notFound, `<h1>${t.notFound}</h1>${nothingYet(view, '')}`);
}
