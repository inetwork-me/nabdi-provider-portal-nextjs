// Walker values + hints for the reviews tours. Format:
//   '<data-tour id or raw selector>': 'text' | ({ locale, rnd }) => 'text'   → what to type in that field (default: its
//                                                                              current value, else '10')
//   '$step:<tour key>:<step key>': async ({ page, target, locale, rnd }) => {}  → do the step yourself (the walker's
//                                                                              generic press / fill can't), then return
// (The search box value is in services.mjs: one key for every filter bar.)
export default {
  'reply-text': ({ locale, rnd }) =>
    locale === 'ar' ? `شكرًا على تقييمك، يسعدنا نخدمك دايم (${rnd()}).` : `Thank you for your review, we're glad to help (${rnd()}).`,
}
