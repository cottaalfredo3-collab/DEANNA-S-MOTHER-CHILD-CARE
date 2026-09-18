import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface HomeActionButtonProps {
  to: string
  title: string
  description: string
  icon: ReactNode
}

export default function HomeActionButton({ to, title, description, icon }: HomeActionButtonProps) {
  return (
    <Link
      to={to}
      className="group flex w-full items-center gap-4 rounded-2xl border-2 border-navy-700 bg-navy-700 px-6 py-6 text-left shadow-lg transition active:scale-[0.98] hover:bg-navy-600 sm:py-7"
    >
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gold-500/15 text-gold-300 ring-1 ring-gold-500/40 group-hover:bg-gold-500/25">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block font-heading text-2xl font-semibold text-cream">{title}</span>
        <span className="mt-0.5 block text-sm text-navy-200">{description}</span>
      </span>
    </Link>
  )
}
