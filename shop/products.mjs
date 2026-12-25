// The catalogue. Prices are in cents.
export const products = [
  {
    id: 'teapot',
    category: 'kitchen',
    price: 2400,
    inStock: true,
    colour: '#d8efe9',
    name: { en: 'Glass teapot', ar: 'إبريق شاي زجاجي' },
    about: {
      en: 'Makes four glasses of tea, with a strainer for the leaves.',
      ar: 'يكفي لأربعة أكواب شاي، ومعه مصفاة للأوراق.',
    },
  },
  {
    id: 'cups',
    category: 'kitchen',
    price: 1850,
    inStock: true,
    colour: '#fde3d3',
    name: { en: 'Coffee cup set', ar: 'طقم فناجين قهوة' },
    about: {
      en: 'Six small cups for Arabic coffee.',
      ar: 'ستة فناجين صغيرة للقهوة العربية.',
    },
  },
  {
    id: 'tray',
    category: 'kitchen',
    price: 1500,
    inStock: true,
    colour: '#f4e8cc',
    name: { en: 'Wooden tray', ar: 'صينية خشبية' },
    about: {
      en: 'Walnut wood, with two handles.',
      ar: 'من خشب الجوز، بمقبضين.',
    },
  },
  {
    id: 'lamp',
    category: 'living',
    price: 3900,
    inStock: true,
    colour: '#fdeeb5',
    name: { en: 'Desk lamp', ar: 'مصباح مكتب' },
    about: {
      en: 'Warm light with three brightness levels.',
      ar: 'إضاءة دافئة بثلاث درجات سطوع.',
    },
  },
  {
    id: 'cushion',
    category: 'living',
    price: 1275,
    inStock: true,
    colour: '#e4e2f6',
    name: { en: 'Linen cushion', ar: 'وسادة كتان' },
    about: {
      en: 'Soft washable cover, 45 cm wide.',
      ar: 'غطاء ناعم قابل للغسل، بعرض 45 سم.',
    },
  },
  {
    id: 'blanket',
    category: 'living',
    price: 4500,
    inStock: true,
    colour: '#f8dce1',
    name: { en: 'Wool blanket', ar: 'بطانية صوف' },
    about: {
      en: 'Light wool for cold evenings.',
      ar: 'صوف خفيف للأمسيات الباردة.',
    },
  },
  {
    id: 'candle',
    category: 'living',
    price: 950,
    inStock: true,
    colour: '#dfeaf6',
    name: { en: 'Scented candle', ar: 'شمعة معطرة' },
    about: {
      en: 'Jasmine scent, burns for 30 hours.',
      ar: 'برائحة الياسمين، تدوم 30 ساعة.',
    },
  },
  {
    id: 'vase',
    category: 'living',
    price: 2800,
    inStock: false,
    colour: '#ebe5dd',
    name: { en: 'Clay vase', ar: 'مزهرية فخارية' },
    about: {
      en: 'Made by hand, 25 cm tall.',
      ar: 'مصنوعة يدويًا، بارتفاع 25 سم.',
    },
  },
];

export const productById = Object.fromEntries(products.map((product) => [product.id, product]));

// People often type ا for أ إ آ, ه for ة and ي for ى, and leave the vowel marks out.
const simplifyArabic = (text) =>
  text
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u0652]/g, '');

export function findProducts({ lang, q, category, sort }, bugs) {
  const simplify = (text) =>
    bugs.searchNeedsHamza ? text.toLowerCase() : simplifyArabic(text.toLowerCase());
  const wanted = simplify(q.trim());

  const found = products.filter(
    (product) =>
      (!category || product.category === category) && simplify(product.name[lang]).includes(wanted),
  );
  if (sort === 'low') found.sort((a, b) => a.price - b.price);
  if (sort === 'high') found.sort((a, b) => b.price - a.price);
  return found;
}
