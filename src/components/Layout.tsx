import type { ReactNode } from 'react'
import Header from './Header'

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-cream">
      <Header />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-10">
        {children}
      </main>
      <footer className="px-4 py-6 text-center text-xs text-navy-500/70">
        &copy; {new Date().getFullYear()} The Catenian Association
      </footer>
    </div>
  )
}
