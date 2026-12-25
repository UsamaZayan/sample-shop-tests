// Version 1.0 of the shop has these six bugs on purpose, so the tests have something to find.
// Version 1.1 fixes all of them.
export function plantedBugs(version) {
  const on = version === '1.0';
  return {
    searchNeedsHamza: on, // Arabic search misses a word typed without its hamza
    discountStacks: on, // the discount is taken again each time the cart changes
    cartPerLanguage: on, // each language has its own cart, so switching shows an empty one
    helpStaysLeft: on, // the Help button doesn't move for Arabic and covers Checkout on phones
    rejectsArabicDigits: on, // a phone number typed as ٠١٢٣ is refused
    doubleClickOrdersTwice: on, // a double-click on "Place order" creates two orders
  };
}
