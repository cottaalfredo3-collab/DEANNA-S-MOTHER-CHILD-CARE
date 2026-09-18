import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'

initializeApp()
const db = getFirestore()

const SUBSCRIPTION_TIERS: Record<string, number> = {
  standard: 120,
  associate: 75,
  life: 900,
}

const CONTRIBUTION_FUNDS = new Set(['general', 'benevolent', 'youth', 'charity'])

function requireAuth(auth: { uid: string; token: { email?: string } } | undefined) {
  if (!auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in to do this.')
  }
  return auth
}

interface SubmitSubscriptionRequest {
  tier: string
  notes?: string
}

export const submitSubscription = onCall<SubmitSubscriptionRequest>(async (request) => {
  const auth = requireAuth(request.auth)
  const { tier, notes } = request.data

  const amount = SUBSCRIPTION_TIERS[tier]
  if (!amount) {
    throw new HttpsError('invalid-argument', 'Unknown membership tier.')
  }

  const doc = await db.collection('subscriptions').add({
    uid: auth.uid,
    email: auth.token.email ?? null,
    tier,
    amount,
    notes: notes?.slice(0, 1000) ?? '',
    status: 'pending',
    createdAt: FieldValue.serverTimestamp(),
  })

  return { id: doc.id, status: 'pending' }
})

interface SubmitContributionRequest {
  amount: number
  fund: string
  message?: string
}

export const submitContribution = onCall<SubmitContributionRequest>(async (request) => {
  const auth = requireAuth(request.auth)
  const { amount, fund, message } = request.data

  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    throw new HttpsError('invalid-argument', 'Please provide a valid contribution amount.')
  }
  if (!CONTRIBUTION_FUNDS.has(fund)) {
    throw new HttpsError('invalid-argument', 'Unknown fund.')
  }

  const doc = await db.collection('contributions').add({
    uid: auth.uid,
    email: auth.token.email ?? null,
    amount,
    fund,
    message: message?.slice(0, 1000) ?? '',
    status: 'pending',
    createdAt: FieldValue.serverTimestamp(),
  })

  return { id: doc.id, status: 'pending' }
})

interface SubmitAdvertisementRequest {
  businessName: string
  contactEmail: string
  description: string
  imagePath: string | null
}

export const submitAdvertisement = onCall<SubmitAdvertisementRequest>(async (request) => {
  const auth = requireAuth(request.auth)
  const { businessName, contactEmail, description, imagePath } = request.data

  if (!businessName?.trim() || !contactEmail?.trim() || !description?.trim()) {
    throw new HttpsError('invalid-argument', 'Business name, contact email and copy are required.')
  }

  if (imagePath && !imagePath.startsWith(`advertisements/${auth.uid}/`)) {
    throw new HttpsError('permission-denied', 'Invalid image path.')
  }

  const doc = await db.collection('advertisements').add({
    uid: auth.uid,
    businessName: businessName.trim().slice(0, 200),
    contactEmail: contactEmail.trim().slice(0, 200),
    description: description.trim().slice(0, 2000),
    imagePath: imagePath ?? null,
    status: 'pending_review',
    createdAt: FieldValue.serverTimestamp(),
  })

  return { id: doc.id, status: 'pending_review' }
})
