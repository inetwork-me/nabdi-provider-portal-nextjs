// Brief §5c route names → the routes built from the Figma map (WAVE1_MAP §2). Both spellings keep working.
// Used by next.config.mjs (server redirects) and the static GitHub Pages runtime (src/lib/static/runtime.jsx).
export const ROUTE_ALIASES = [
  ['/bookings/requests', '/bookings'],
  ['/schedule/working-days', '/schedule'],
  ['/schedule/doctors/:id', '/schedule/staff/:id'],
  ['/home-care/dispatch', '/home-care'],
  ['/settings/facility', '/settings'],
  ['/pay/:id', '/bookings/cases/:id/pay'],
]
