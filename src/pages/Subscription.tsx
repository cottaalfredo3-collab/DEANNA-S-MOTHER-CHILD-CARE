import { type FormEvent, useState } from 'react'
import { httpsCallable } from 'firebase/functions'
import Layout from '../components/Layout'
import PageHeading from '../components/PageHeading'
import { functions } from '../lib/firebase'
import { useAuth } from '../context/AuthContext'

const TIERS = [
  { id: 'standard', label: 'Standard membership', amount: 120 },
  { id: 'associate', label: 'Associate membership', amount: 75 },
  { id: 'life', label: 'Life membership', amount: 900 },
] as const

interface SubmitSubscriptionResult {
  id: string
  status: string
}

export default function Subscription() {
  const { user } = useAuth()
  const [tier, setTier] = useState<(typeof TIERS)[number]['id']>('standard')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<SubmitSubscriptionResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const submitSubscription = httpsCallable<
        { tier: string; notes: string },
        SubmitSubscriptionResult
      >(functions, 'submitSubscription')
      const { data } = await submitSubscription({ tier, notes })
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your subscription. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const selected = TIERS.find((t) => t.id === tier)!

  return (
    <Layout>
      <PageHeading
        title="Subscription"
        subtitle="Renew or start your annual Catenian membership subscription."
      />

      {result ? (
        <div className="rounded-xl border border-gold-400 bg-gold-50 p-6 text-navy-800">
          <p className="font-heading text-xl font-semibold">Request received</p>
          <p className="mt-2 text-sm">
            Reference <span className="font-mono">{result.id}</span> — status{' '}
            <span className="font-medium">{result.status}</span>. A member of the treasurer's
            team will be in touch to confirm payment.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-navy-700">Membership tier</legend>
            {TIERS.map((t) => (
              <label
                key={t.id}
                className={`flex cursor-pointer items-center justify-between rounded-lg border px-4 py-3 transition ${
                  tier === t.id ? 'border-gold-500 bg-gold-50' : 'border-navy-200'
                }`}
              >
                <span className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="tier"
                    value={t.id}
                    checked={tier === t.id}
                    onChange={() => setTier(t.id)}
                    className="accent-gold-500"
                  />
                  {t.label}
                </span>
                <span className="font-medium text-navy-700">£{t.amount}</span>
              </label>
            ))}
          </fieldset>

          <label className="flex flex-col gap-1 text-sm font-medium text-navy-700">
            Notes for the treasurer (optional)
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
            {submitting ? 'Submitting…' : `Submit request — £${selected.amount}`}
          </button>
          <p className="text-xs text-navy-500">
            This records your subscription request. Payment is arranged separately with the
            branch treasurer.
          </p>
        </form>
      )}
    </Layout>
  )
}
