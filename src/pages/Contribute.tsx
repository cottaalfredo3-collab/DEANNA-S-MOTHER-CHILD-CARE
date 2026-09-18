import { type FormEvent, useState } from 'react'
import { httpsCallable } from 'firebase/functions'
import Layout from '../components/Layout'
import PageHeading from '../components/PageHeading'
import { functions } from '../lib/firebase'
import { useAuth } from '../context/AuthContext'

interface SubmitContributionResult {
  id: string
  status: string
}

export default function Contribute() {
  const { user } = useAuth()
  const [amount, setAmount] = useState('25')
  const [fund, setFund] = useState('general')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<SubmitContributionResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    const numericAmount = Number(amount)
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid contribution amount.')
      return
    }

    setSubmitting(true)
    try {
      const submitContribution = httpsCallable<
        { amount: number; fund: string; message: string },
        SubmitContributionResult
      >(functions, 'submitContribution')
      const { data } = await submitContribution({ amount: numericAmount, fund, message })
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your contribution. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <PageHeading
        title="Contribute"
        subtitle="Make a one-off contribution to a Catenian fund or appeal."
      />

      {result ? (
        <div className="rounded-xl border border-gold-400 bg-gold-50 p-6 text-navy-800">
          <p className="font-heading text-xl font-semibold">Thank you</p>
          <p className="mt-2 text-sm">
            Reference <span className="font-mono">{result.id}</span> — status{' '}
            <span className="font-medium">{result.status}</span>. Your contribution has been
            recorded.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <label className="flex flex-col gap-1 text-sm font-medium text-navy-700">
            Amount (£)
            <input
              required
              type="number"
              min={1}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="rounded-md border border-navy-200 px-3 py-2 text-navy-900 outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-navy-700">
            Fund
            <select
              value={fund}
              onChange={(e) => setFund(e.target.value)}
              className="rounded-md border border-navy-200 px-3 py-2 text-navy-900 outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500"
            >
              <option value="general">General fund</option>
              <option value="benevolent">Benevolent fund</option>
              <option value="youth">Youth &amp; education</option>
              <option value="charity">Charity appeal</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-navy-700">
            Message (optional)
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              className="rounded-md border border-navy-200 px-3 py-2 text-navy-900 outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500"
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting || !user}
            className="rounded-md bg-navy-700 px-4 py-2.5 font-medium text-cream transition hover:bg-navy-600 disabled:opacity-60"
          >
            {submitting ? 'Submitting…' : 'Contribute'}
          </button>
        </form>
      )}
    </Layout>
  )
}
