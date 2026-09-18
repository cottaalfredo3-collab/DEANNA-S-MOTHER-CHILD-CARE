import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Header() {
  const { user, logOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await logOut()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-20 bg-navy-700 text-cream shadow-md">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="min-w-0">
          <h1 className="truncate font-heading text-xl font-semibold tracking-wide text-gold-300 sm:text-2xl">
            The Catenian Association
          </h1>
        </Link>

        {user ? (
          <button
            type="button"
            onClick={handleSignOut}
            className="shrink-0 rounded-md border border-gold-500/60 px-3 py-1.5 text-sm font-medium text-gold-200 transition hover:bg-navy-600"
          >
            Sign out
          </button>
        ) : (
          <Link
            to="/login"
            className="shrink-0 rounded-md border border-gold-500/60 px-3 py-1.5 text-sm font-medium text-gold-200 transition hover:bg-navy-600"
          >
            Sign in
          </Link>
        )}
      </div>
    </header>
  )
}
