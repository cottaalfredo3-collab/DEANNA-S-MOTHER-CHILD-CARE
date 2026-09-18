import { type ChangeEvent, type FormEvent, useState } from 'react'
import { httpsCallable } from 'firebase/functions'
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import Layout from '../components/Layout'
import PageHeading from '../components/PageHeading'
import { functions, storage } from '../lib/firebase'
import { useAuth } from '../context/AuthContext'

const MAX_FILE_BYTES = 5 * 1024 * 1024

interface SubmitAdvertisementResult {
  id: string
  status: string
}

export default function Advertise() {
  const { user } = useAuth()
  const [businessName, setBusinessName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [progress, setProgress] = useState<string | null>(null)
  const [result, setResult] = useState<SubmitAdvertisementResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null
    setFileError(null)
    if (selected && selected.size > MAX_FILE_BYTES) {
      setFileError('Image must be smaller than 5MB.')
      setFile(null)
      return
    }
    if (selected && !selected.type.startsWith('image/')) {
      setFileError('Please choose an image file.')
      setFile(null)
      return
    }
    setFile(selected)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!user) {
      setError('You must be signed in to submit an advertisement.')
      return
    }

    setSubmitting(true)
    try {
      let imagePath: string | null = null

      if (file) {
        setProgress('Uploading image…')
        const path = `advertisements/${user.uid}/${Date.now()}-${file.name}`
        const storageRef = ref(storage, path)
        await uploadBytes(storageRef, file, { contentType: file.type })
        await getDownloadURL(storageRef)
        imagePath = path
      }

      setProgress('Submitting advertisement…')
      const submitAdvertisement = httpsCallable<
        { businessName: string; contactEmail: string; description: string; imagePath: string | null },
        SubmitAdvertisementResult
      >(functions, 'submitAdvertisement')
      const { data } = await submitAdvertisement({ businessName, contactEmail, description, imagePath })
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your advertisement. Please try again.')
    } finally {
      setSubmitting(false)
      setProgress(null)
    }
  }

  return (
    <Layout>
      <PageHeading
        title="Advertise"
        subtitle="Submit an advertisement for the circular or online directory."
      />

      {result ? (
        <div className="rounded-xl border border-gold-400 bg-gold-50 p-6 text-navy-800">
          <p className="font-heading text-xl font-semibold">Advertisement submitted</p>
          <p className="mt-2 text-sm">
            Reference <span className="font-mono">{result.id}</span> — status{' '}
            <span className="font-medium">{result.status}</span>. Our editorial team will review
            it shortly.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <label className="flex flex-col gap-1 text-sm font-medium text-navy-700">
            Business / organisation name
            <input
              required
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="rounded-md border border-navy-200 px-3 py-2 text-navy-900 outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-navy-700">
            Contact email
            <input
              required
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="rounded-md border border-navy-200 px-3 py-2 text-navy-900 outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-navy-700">
            Advertisement copy
            <textarea
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="rounded-md border border-navy-200 px-3 py-2 text-navy-900 outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-navy-700">
            Artwork (optional, image up to 5MB)
            <input type="file" accept="image/*" onChange={handleFileChange} className="text-sm" />
          </label>
          {fileError && <p className="text-sm text-red-600">{fileError}</p>}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting || !user}
            className="rounded-md bg-navy-700 px-4 py-2.5 font-medium text-cream transition hover:bg-navy-600 disabled:opacity-60"
          >
            {submitting ? progress ?? 'Submitting…' : 'Submit advertisement'}
          </button>
        </form>
      )}
    </Layout>
  )
}
