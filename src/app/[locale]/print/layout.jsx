import { connection } from 'next/server'
import { Suspense } from 'react'

// Print views (D16): A4 pages without the portal shell, opened in a new tab; the browser prints / saves them as PDF.
// Builders own the content (A: settlement + statement, B: invoice). Every page reads the session itself and answers
// notFound / forbidden like the API (no redirect into the shell).
export const metadata = { robots: { index: false } }

export default function PrintLayout({ children }) {
  return (
    <Suspense fallback={null}>
      <Dynamic>{children}</Dynamic>
    </Suspense>
  )
}
async function Dynamic({ children }) {
  await connection()
  return <div className="mx-auto min-h-screen w-full max-w-[210mm] bg-background p-[12mm] text-foreground print:p-0">{children}</div>
}
