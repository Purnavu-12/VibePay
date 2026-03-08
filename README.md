# ⚡ VibePay

**Drop-in payment infrastructure for vibe-coded apps.** One script tag. One API call. Get paid.

VibePay is a micro-SaaS that lets developers add Stripe-powered payments to any website with a single line of code. It ships with:

- 🎨 **Embeddable SDK** — a `<script>` tag that pops a beautiful checkout modal
- 💳 **Stripe integration** — real payments via PaymentIntents (test mode ready)
- 📄 **Demo product** — a Markdown → PDF converter paywalled at $5
- 🧑‍💻 **Developer dashboard** — GitHub OAuth login, project management, SDK snippets, transaction tracking

---

## Table of Contents

- [Demo](#demo)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [VibePay SDK](#vibepay-sdk)
- [Developer Dashboard](#developer-dashboard)
- [API Reference](#api-reference)
- [Testing Payments](#testing-payments)
- [Deployment](#deployment)
- [License](#license)

---

## Demo

| Page | URL | Description |
|------|-----|-------------|
| **Markdown → PDF** | `http://localhost:3000` | Live editor + preview, $5 paywall, PDF download |
| **Developer Dashboard** | `http://localhost:3000/dashboard` | GitHub login, project registration, SDK code, transactions |
| **Test Checkout** | `http://localhost:3000/test-checkout.html` | Standalone SDK test page |

---

## Architecture

```
┌──────────────────────────────────────────────────────┐
│                   Browser / Client                    │
│                                                       │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │ vibepay.js  │  │  page.tsx    │  │  dashboard   │ │
│  │   (SDK)     │  │ (MD→PDF app) │  │  (Dev panel) │ │
│  └──────┬──────┘  └──────┬───────┘  └──────┬───────┘ │
└─────────┼────────────────┼─────────────────┼─────────┘
          │                │                 │
          ▼                ▼                 ▼
┌──────────────────────────────────────────────────────┐
│                 Next.js API Routes                    │
│                                                       │
│  POST /api/pay          → Stripe PaymentIntent        │
│  GET  /api/projects     → List user projects          │
│  POST /api/projects     → Create project + projectId  │
│  */api/auth/*           → NextAuth GitHub OAuth       │
└──────────────────────────┬───────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │   Stripe (test mode)   │
              │   JSON file store      │
              └────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | [Next.js 16](https://nextjs.org) (App Router) |
| Language | TypeScript |
| Styling | [Tailwind CSS v4](https://tailwindcss.com) |
| Payments | [Stripe](https://stripe.com) (PaymentIntents API) |
| Auth | [NextAuth.js](https://next-auth.js.org) (GitHub OAuth) |
| PDF Generation | [jsPDF](https://github.com/parallax/jsPDF) |
| Data Store | JSON file (`data/projects.json`) |

---

## Project Structure

```
vibepay/
├── app/
│   ├── layout.tsx                    # Root layout with SessionProvider
│   ├── page.tsx                      # Markdown → PDF converter (main product)
│   ├── globals.css                   # Tailwind CSS imports + theme
│   ├── providers.tsx                 # NextAuth SessionProvider wrapper
│   ├── api/
│   │   ├── pay/
│   │   │   └── route.ts             # POST — create Stripe PaymentIntent
│   │   ├── projects/
│   │   │   └── route.ts             # GET/POST — manage developer projects
│   │   └── auth/
│   │       └── [...nextauth]/
│   │           └── route.ts          # NextAuth GitHub OAuth handler
│   └── dashboard/
│       └── page.tsx                  # Developer dashboard (GitHub login)
├── lib/
│   └── store.ts                      # JSON file-based data store
├── public/
│   ├── vibepay.js                    # Embeddable VibePay SDK
│   └── test-checkout.html            # Standalone SDK test page
├── .env.local                        # Environment variables (git-ignored)
├── package.json
├── tsconfig.json
├── next.config.ts
├── eslint.config.mjs
└── postcss.config.mjs
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9
- A **Stripe** account (test mode)
- A **GitHub OAuth App** (for dashboard login)

### Installation

```bash
# Clone the repo
git clone https://github.com/Purnavu-12/VibePay.git
cd VibePay

# Install dependencies
npm install

# Set up environment variables (see section below)
cp .env.example .env.local
# Edit .env.local with your keys

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — the Markdown → PDF converter is live.
Open [http://localhost:3000/dashboard](http://localhost:3000/dashboard) — the developer dashboard.

---

## Environment Variables

Create a `.env.local` file in the project root:

```env
# Stripe
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key

# NextAuth
NEXTAUTH_SECRET=any-random-secret-string
NEXTAUTH_URL=http://localhost:3000

# GitHub OAuth — create at https://github.com/settings/developers
# Callback URL: http://localhost:3000/api/auth/callback/github
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
```

### Setting up GitHub OAuth

1. Go to [GitHub Developer Settings → OAuth Apps](https://github.com/settings/developers)
2. Click **"New OAuth App"**
3. Fill in:
   - **Application name:** VibePay (Dev)
   - **Homepage URL:** `http://localhost:3000`
   - **Authorization callback URL:** `http://localhost:3000/api/auth/callback/github`
4. Copy Client ID and Client Secret into `.env.local`

---

## VibePay SDK

The SDK (`public/vibepay.js`) is a standalone JavaScript file that can be embedded on any website.

### Quick Start

```html
<script src="https://your-domain.com/vibepay.js"></script>
<script>
  VibePay.checkout({
    amount: 5,                        // Amount in USD
    projectId: "vp_your_project_id",  // From the dashboard
    email: "you@example.com"          // Developer payout email
  });
</script>
```

### How It Works

1. **Loads Stripe.js** dynamically (no extra script tags needed)
2. **Calls `POST /api/pay`** to create a Stripe PaymentIntent
3. **Renders a checkout modal** with a Stripe card element
4. **Processes payment** and returns `{ success: true, paymentIntent }` or `{ success: false, error }`

### SDK API

```typescript
VibePay.checkout(options: {
  amount: number;       // Payment amount in USD (e.g., 5 for $5.00)
  projectId: string;    // Your unique project identifier
  email: string;        // Developer/payout email address
}): Promise<{
  success: boolean;
  paymentIntent?: object;  // Stripe PaymentIntent on success
  error?: string;          // Error message on failure
}>
```

---

## Developer Dashboard

The dashboard at `/dashboard` provides:

### Features

- **GitHub OAuth Login** — secure authentication via NextAuth.js
- **Project Registration** — form with project name, URL, and payout email
- **SDK Code Generation** — auto-generates a unique `vp_*` project ID and copyable snippet
- **Transaction Table** — displays recent payments with status badges (demo data)
- **Revenue Stats** — total payments, revenue, and active project count

### Data Storage

Projects are stored in `data/projects.json` (auto-created on first write). This is a simple file-based store suitable for development and demos. Replace with a database (PostgreSQL, MongoDB, etc.) for production.

---

## API Reference

### `POST /api/pay`

Creates a Stripe PaymentIntent for processing a payment.

**Request Body:**
```json
{
  "amount": 5,
  "projectId": "vp_abc123",
  "developerEmail": "dev@example.com"
}
```

**Response:**
```json
{
  "clientSecret": "pi_xxx_secret_xxx"
}
```

### `GET /api/projects`

Returns all projects for the authenticated user.

**Headers:** Requires NextAuth session cookie.

**Response:**
```json
{
  "projects": [
    {
      "projectId": "vp_abc123def456",
      "name": "My Tool",
      "url": "https://mytool.com",
      "payoutEmail": "me@example.com",
      "userId": "12345",
      "createdAt": "2026-03-06T10:00:00.000Z"
    }
  ]
}
```

### `POST /api/projects`

Creates a new project and generates a unique project ID.

**Headers:** Requires NextAuth session cookie.

**Request Body:**
```json
{
  "name": "My Tool",
  "url": "https://mytool.com",
  "payoutEmail": "me@example.com"
}
```

**Response:**
```json
{
  "project": {
    "projectId": "vp_a1b2c3d4e5f6g7h8",
    "name": "My Tool",
    "url": "https://mytool.com",
    "payoutEmail": "me@example.com",
    "userId": "12345",
    "createdAt": "2026-03-06T10:00:00.000Z"
  }
}
```

---

## Testing Payments

Use Stripe's test card numbers:

| Card Number | Scenario |
|-------------|----------|
| `4242 4242 4242 4242` | Successful payment |
| `4000 0000 0000 0002` | Card declined |
| `4000 0025 0000 3155` | Requires 3D Secure |

- **Expiry:** Any future date (e.g., `12/27`)
- **CVC:** Any 3 digits (e.g., `123`)
- **ZIP:** Any 5 digits (e.g., `10001`)

### Full Test Flow

1. Open `http://localhost:3000`
2. Type some markdown in the editor
3. Click **"Pay $5 & Unlock Download"**
4. Enter test card `4242 4242 4242 4242`
5. Payment succeeds → click **"Download PDF"**
6. Check your [Stripe Dashboard](https://dashboard.stripe.com/test/payments) for the test payment

---

## Deployment

### Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

Set the environment variables in the Vercel dashboard under **Settings → Environment Variables**.

### Other Platforms (Few change are needed to be do)

The app is a standard Next.js application. It can be deployed on any platform that supports Next.js:

- **Railway** — `railway up`
- **Render** — connect your GitHub repo
- **AWS Amplify** — connect your GitHub repo
- **Docker** — use `next build && next start`

---

## License

MIT — use it, fork it, ship it. Build something great.
