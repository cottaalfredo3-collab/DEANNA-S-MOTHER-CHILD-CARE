import { type FormEvent, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'

type Mode = 'signIn' | 'signUp'

export default function Login() {
  const { signInWithEmail, signUpWithEmail, signInWithGoogle } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/'

  const [mode, setMode] = useState<Mode>('signIn')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      if (mode === 'signIn') {
        await signInWithEmail(email, password)
      } else {
        await signUpWithEmail(name, email, password)
      }
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogle = async () => {
    setError(null)
    setSubmitting(true)
    try {
      await signInWithGoogle()
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <div className="mx-auto w-full max-w-sm py-6">
        <h2 className="text-center font-heading text-2xl font-semibold text-navy-800">
          {mode === 'signIn' ? 'Member sign in' : 'Create your account'}
        </h2>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          {mode === 'signUp' && (
            <label className="flex flex-col gap-1 text-sm font-medium text-navy-700">
              Full name
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-md border border-navy-200 px-3 py-2 text-navy-900 outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500"
              />
            </label>
          )}

          <label className="flex flex-col gap-1 text-sm font-medium text-navy-700">
            Email
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-md border border-navy-200 px-3 py-2 text-navy-900 outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-navy-700">
            Password
            <input
              required
              minLength={6}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-md border border-navy-200 px-3 py-2 text-navy-900 outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500"
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 rounded-md bg-navy-700 px-4 py-2.5 font-medium text-cream transition hover:bg-navy-600 disabled:opacity-60"
          >
            {mode === 'signIn' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-navy-400">
          <span className="h-px flex-1 bg-navy-200" />
          or
          <span className="h-px flex-1 bg-navy-200" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={submitting}
          className="w-full rounded-md border border-navy-300 px-4 py-2.5 font-medium text-navy-700 transition hover:bg-navy-50 disabled:opacity-60"
        >
          Continue with Google
        </button>

        <button
          type="button"
          onClick={() => setMode(mode === 'signIn' ? 'signUp' : 'signIn')}
          className="mt-6 w-full text-center text-sm text-gold-600 hover:underline"
        >
          {mode === 'signIn' ? "Don't have an account? Create one" : 'Already a member? Sign in'}
        </button>
      </div>
    </Layout>
  )
}
