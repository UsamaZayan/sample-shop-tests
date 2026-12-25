import { test as base } from '@playwright/test';
import { Shop } from './shop';
import { words, type Lang, type Words } from './words';

export type LanguageOption = { lang: Lang };

/** Playwright's test, plus the language under test, the words it should show, and the shop. */
export const test = base.extend<LanguageOption & { words: Words; shop: Shop }>({
  lang: ['en', { option: true }],
  words: async ({ lang }, use) => use(words[lang]),
  shop: async ({ page, lang, words }, use) => use(new Shop(page, lang, words)),
});

/** Marks a test as one customer journey. The client report shows the description. */
export const journey = (id: string, description: string) => ({
  tag: `@${id}`,
  annotation: { type: 'journey', description },
});

export { expect } from '@playwright/test';
