// Walker values + hints for the settings tours. Format:
//   '<data-tour id or raw selector>': 'text' | ({ locale, rnd }) => 'text'   → what to type in that field (default: its
//                                                                              current value, else '10')
//   '$step:<tour key>:<step key>': async ({ page, target, locale, rnd }) => {}  → do the step yourself (the walker's
//                                                                              generic press / fill can't), then return
export default {
  // New branch / clinic: unique names (re-runs add more on the same store), a landline and a licence number.
  'branch-name': ({ rnd }) => `فرع التجربة ${rnd()}`,
  'branch-name-en': ({ rnd }) => `Test branch ${rnd()}`,
  'branch-district': ({ locale }) => (locale === 'ar' ? 'الملقا' : 'Al Malqa'),
  'branch-phone': '0112345678',
  'branch-licence': ({ rnd }) => `1400${rnd()}`,
  'clinic-name': ({ locale, rnd }) => (locale === 'ar' ? `عيادة التجربة ${rnd()}` : `Test clinic ${rnd()}`),
}
