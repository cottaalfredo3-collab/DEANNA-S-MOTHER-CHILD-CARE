# The Catenian Association — PWA

A mobile-first Progressive Web App for The Catenian Association, built with
React, Tailwind CSS and Firebase (Auth, Firestore, Storage, Cloud Functions).

## Design

- Header always reads **"The Catenian Association"** — never a page/sub-body
  name. Page context is shown as a heading in the page body instead.
- Palette: navy `#1F3864` and gold `#B8860B` on a warm cream background.
- Headings use the EB Garamond family; body copy uses Source Sans 3.
- Home screen presents three large actions: **Subscription**, **Contribute**,
  **Advertise**.

## Stack

- **React 19 + TypeScript + Vite**, styled with **Tailwind CSS v4**.
- **vite-plugin-pwa** for the web app manifest and service worker (installable,
  offline-capable app shell).
- **Firebase**
  - **Auth** — email/password and Google sign-in.
  - **Firestore** — `subscriptions`, `contributions`, `advertisements`
    collections, written only via Cloud Functions and readable by their owner.
  - **Storage** — advertisement artwork, uploaded to the member's own folder.
  - **Cloud Functions** (`functions/`) — `submitSubscription`,
    `submitContribution`, `submitAdvertisement` callables that validate input
    server-side and write to Firestore with the Admin SDK.

## Getting started

```bash
npm install
cp .env.example .env   # fill in your Firebase web app config
npm run dev
```

### Firebase project setup

1. Create a Firebase project and register a web app.
2. Enable **Authentication** (Email/Password and Google providers),
   **Firestore**, and **Storage**.
3. Copy the web app config into `.env` (see `.env.example`).
4. Set the project id in `.firebaserc`.
5. Install function dependencies and deploy rules/functions:

   ```bash
   cd functions && npm install && cd ..
   firebase deploy --only firestore:rules,storage:rules,functions
   ```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Lint with oxlint |

Cloud Functions live in `functions/` with their own `package.json`
(`npm run build` / `npm run serve` / `npm run deploy`).
