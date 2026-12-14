import { notFound } from 'next/navigation'

// Any portal URL with no route (e.g. /ar/home-care/oops) → the localised not-found inside the shell.
export default function CatchAll() {
  notFound()
}
