import { Link } from 'react-router-dom'

export default function PageHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <Link to="/" className="text-sm font-medium text-gold-600 hover:underline">
        &larr; Back to home
      </Link>
      <h2 className="mt-2 font-heading text-3xl font-semibold text-navy-800">{title}</h2>
      {subtitle && <p className="mt-1 text-navy-600">{subtitle}</p>}
    </div>
  )
}
