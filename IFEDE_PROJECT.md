# 💞 Ifede — Master Project Document

> **Purpose:** This is the single source of truth for the Ifede project. Update it at the end of every session. Paste the relevant version section into Gemini AI Studio or Antigravity at the start of each new session. Only paste the version you are currently building — do not paste V2 or V3 content into V1 sessions.

---

## 📋 Project Overview

**App Name:** Ifede
**Meaning:** "Love has arrived" (Yoruba)
**Tagline:** Love has arrived in Lagos
**Domain:** ifede.com.ng
**Type:** Relationship / Dating Web App (PWA — Progressive Web App)
**Target Market:** Lagos, Nigeria (launch city) → Nigeria → West Africa → Diaspora
**Primary Language:** English
**Build Strategy:** Gemini 1.5 Flash (free) for bulk sessions + Antigravity (paid) for complex sessions

### Core Concept
Men and women connect on Ifede — a name that means "love has arrived" in Yoruba. New users receive **50 free coins on signup** to like profiles and start chatting. When coins run out mid-conversation, a three-path modal appears: subscribe for unlimited messaging, refer a friend to earn 50 free coins instantly, or buy a coin pack. Paid subscribers get unlimited texting. Every user has a referral link. Diaspora users can pay in USD.

### Launch Strategy
- **Launch city:** Lagos only (Yaba, Surulere, Ikeja, Lekki focus)
- **Seed women first:** Recruit 200 female users before opening male acquisition
- **Happy Hour:** Daily push at 8PM → "🔥 [X] singles are online right now"
- **Show activity:** Display online count and new member count on discovery page

---

## 🗺️ Version Roadmap

| Version | Features | Goal | Timeline |
|---|---|---|---|
| **V1 — Launch** | Auth, profiles, discovery, matching, chat, subscriptions, coins, referrals, push, PWA | Get live and earning | 4–6 weeks |
| **V2 — Engagement** | Voice calls, video calls, better moderation, happy hour automation | Deepen engagement | Month 2–3 |
| **V3 — Economy** | Withdrawals, withdrawal share card, live streaming, legal review | Scale monetisation | Month 4+ |

---

## 🛠️ Tech Stack (All Versions)

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Database & Auth | Supabase (PostgreSQL + Auth + Storage + Realtime) |
| NGN Subscriptions | Paystack |
| Coin Purchases + USD | Flutterwave (OPay, PalmPay, USSD, card, mobile money) |
| Voice & Video (V2) | Agora.io |
| Live Streaming (V3) | Agora.io (LiveBroadcasting mode) |
| Push Notifications | Web Push API + `web-push` Node.js library |
| Hosting | Hetzner VPS + Coolify |
| PWA | next-pwa |

---

## 🎨 Brand & Design

| Token | Value |
|---|---|
| Primary pink | `#f0a0b0` |
| Background | `#08010f` |
| Surface | `rgba(255,255,255,0.04)` |
| Border | `rgba(255,255,255,0.08)` |
| Green (success) | `#4ade80` |
| Red (error) | `#f87171` |
| Gold (referral/reward) | `#f59e0b` |
| Display font | Cormorant Garamond (700) |
| Body font | DM Sans (400, 600, 800) |

---

## 🌍 Environment Variables (Full Project)

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Paystack (NGN subscriptions — V1)
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=
PAYSTACK_SECRET_KEY=
PAYSTACK_WEBHOOK_SECRET=

# Flutterwave (coin purchases + USD subscriptions — V1)
NEXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY=
FLUTTERWAVE_SECRET_KEY=
FLUTTERWAVE_WEBHOOK_SECRET=
FLUTTERWAVE_ENCRYPTION_KEY=

# Agora (voice/video calls — V2, live streaming — V3)
AGORA_APP_ID=
AGORA_APP_CERTIFICATE=

# Web Push (V1)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_EMAIL=mailto:hello@ifede.com.ng

# App
NEXT_PUBLIC_APP_URL=https://ifede.com.ng
```

> For V1 sessions only: you need Supabase, Paystack, Flutterwave, Web Push, and App URL. Agora is not needed until V2.

---

---

# ✅ VERSION 1 — LAUNCH BUILD

> **Goal:** Get Ifede live and earning revenue as fast as possible.
> **Sessions:** 8 sessions total
> **Tool:** Gemini Flash (Sessions 1–7) + Antigravity (Session 8)

---

## V1 Features

- ✅ Auth (email + password)
- ✅ 5-step onboarding with photo upload + selfie verification for women
- ✅ 50 free coins on signup (500 coins for Founding Members)
- ✅ Founding Member badge (first 500 users only — permanent badge + 500 bonus coins)
- ✅ Profile discovery with blurred photos until match
- ✅ "New Tonight" activity stats (online now, joined today, matches today)
- ✅ Selfie verification system (women upload selfie → admin approves → verified badge)
- ✅ Like system + mutual match detection
- ✅ Text chat (coin-gated for free users, free for subscribers)
- ✅ Out-of-coins modal (3 paths: subscribe / refer / buy coins)
- ✅ Subscriptions: NGN via Paystack + USD via Flutterwave
- ✅ Coin purchases via Flutterwave (OPay, PalmPay, USSD, card)
- ✅ Referral programme (50 coins signup + 100 coins on subscription)
- ✅ Contact sharing detection + strike system
- ✅ Push notifications (welcome, match, message, Happy Hour, referral, expiry)
- ✅ PWA + install banner
- ✅ Happy Hour daily push (8PM) + 9PM reminder for non-openers
- ✅ Pre-launch waitlist page at `/` (name, gender, age, area, WhatsApp)
- ❌ Voice calls → V2
- ❌ Video calls → V2
- ❌ Withdrawals → V3
- ❌ Live streaming → V3

---

## V1 Monetisation

### Free Coins on Signup
- Every new user gets **50 coins** on completing onboarding
- `free_coins_claimed` flag prevents multi-account abuse
- Free coins cover: likes (2 coins) + messages (5 coins/message)

### Referral Programme
- Every user gets a unique link: `ifede.com.ng/join?ref=CODE`
- Friend signs up → both get 50 bonus coins
- Friend subscribes → referrer gets 100 additional coins
- Tracked in `referrals` table with idempotency flags

### Subscription Plans

#### NGN — Paystack
| Plan | Price | Saving |
|---|---|---|
| Daily | ₦970/day | — |
| Weekly | ₦4,500/week | Save ₦2,290 |
| Monthly | ₦14,000/month | Save ₦15,100 |

#### USD — Flutterwave (diaspora)
| Plan | Price | Saving |
|---|---|---|
| Daily | $1/day | — |
| Weekly | $5/week | Save $2 |
| Monthly | $15/month | Save $15 |

### Coin Packs — Flutterwave
| Pack | Coins | NGN | USD |
|---|---|---|---|
| Starter | 100 | ₦500 | $0.50 |
| Popular 🔥 | 500 | ₦2,000 | $2 |
| Value 💎 | 2,000 | ₦5,000 | $5 |
| Premium 👑 | 5,000 | ₦10,000 | $10 |

### Coin Costs
| Action | Cost |
|---|---|
| Like a profile | 2 coins |
| Send a message (free user) | 5 coins |
| Send a message (subscribed) | Free |

---

## V1 Access Control

| Feature | Free (no coins) | Free (has coins) | Subscribed |
|---|---|---|---|
| Browse profiles | ✅ | ✅ | ✅ |
| See blurred photos | ✅ | ✅ | ✅ |
| Photos revealed after match | ✅ | ✅ | ✅ |
| Receive likes | ✅ | ✅ | ✅ |
| View matches | ✅ | ✅ | ✅ |
| Share referral link | ✅ | ✅ | ✅ |
| Like a profile | ❌ → modal | ✅ 2 coins | ✅ free |
| Send a message | ❌ → modal | ✅ 5 coins | ✅ free |
| Buy coin packs | ✅ | ✅ | ✅ |
| Request coins from match | ❌ → modal | ❌ → modal | ✅ |
| Gift coins to match | ✅ | ✅ | ✅ |

---

## V1 Database Schema

### Table: `waitlist`
```sql
id              uuid PRIMARY KEY DEFAULT gen_random_uuid()
name            text NOT NULL
gender          text NOT NULL  -- 'Man' | 'Woman'
age_range       text NOT NULL
area            text NOT NULL  -- Lagos area
whatsapp        text (nullable)
email           text (nullable)
created_at      timestamptz DEFAULT now()
```

### Table: `profiles`
```sql
id                   uuid PRIMARY KEY references auth.users
gender               text  -- 'male' | 'female'
name                 text
age                  integer
city                 text
bio                  text (nullable)
interests            text[] (nullable)
photo_urls           text[] (nullable, max 3)
is_online            boolean DEFAULT false
coin_balance         integer DEFAULT 0
free_coins_claimed   boolean DEFAULT false
is_founding_member   boolean DEFAULT false
referral_code        text UNIQUE
referred_by          uuid REFERENCES profiles.id (nullable)
verification_status  text DEFAULT 'unverified'  -- 'unverified' | 'pending' | 'verified' (women only)
selfie_url           text (nullable)             -- selfie photo uploaded for verification
strike_count         integer DEFAULT 0
is_banned            boolean DEFAULT false
is_admin             boolean DEFAULT false
last_seen            timestamptz (nullable)
created_at           timestamptz DEFAULT now()
```

### Table: `subscriptions`
```sql
id              uuid PRIMARY KEY DEFAULT gen_random_uuid()
user_id         uuid REFERENCES profiles.id
plan            text  -- 'daily' | 'weekly' | 'monthly'
currency        text DEFAULT 'NGN'  -- 'NGN' | 'USD'
provider        text  -- 'paystack' | 'flutterwave'
payment_ref     text
starts_at       timestamptz
expires_at      timestamptz
is_active       boolean DEFAULT true
created_at      timestamptz DEFAULT now()
```

### Table: `referrals`
```sql
id                  uuid PRIMARY KEY DEFAULT gen_random_uuid()
referrer_id         uuid REFERENCES profiles.id
referred_id         uuid REFERENCES profiles.id UNIQUE
signup_coins_paid   boolean DEFAULT false
sub_coins_paid      boolean DEFAULT false
created_at          timestamptz DEFAULT now()
```

### Table: `likes`
```sql
id              uuid PRIMARY KEY DEFAULT gen_random_uuid()
from_user_id    uuid REFERENCES profiles.id
to_user_id      uuid REFERENCES profiles.id
created_at      timestamptz DEFAULT now()
UNIQUE(from_user_id, to_user_id)
```

### Table: `matches`
```sql
id              uuid PRIMARY KEY DEFAULT gen_random_uuid()
user_a_id       uuid REFERENCES profiles.id
user_b_id       uuid REFERENCES profiles.id
matched_at      timestamptz DEFAULT now()
```

### Table: `messages`
```sql
id              uuid PRIMARY KEY DEFAULT gen_random_uuid()
match_id        uuid REFERENCES matches.id
sender_id       uuid REFERENCES profiles.id
content         text
is_blocked      boolean DEFAULT false
created_at      timestamptz DEFAULT now()
```

### Table: `coin_ledger`
```sql
id              uuid PRIMARY KEY DEFAULT gen_random_uuid()
user_id         uuid REFERENCES profiles.id
type            text  -- 'signup_bonus' | 'referral_bonus' | 'purchase' | 'gift_sent' | 'gift_received' | 'spent_like' | 'spent_message'
amount          integer  -- positive = credit, negative = debit
balance_after   integer
ref             text (nullable)
provider        text (nullable)  -- 'paystack' | 'flutterwave' | null
created_at      timestamptz DEFAULT now()
```

### Table: `coin_requests`
```sql
id              uuid PRIMARY KEY DEFAULT gen_random_uuid()
from_user_id    uuid REFERENCES profiles.id
to_user_id      uuid REFERENCES profiles.id
amount          integer
status          text DEFAULT 'pending'  -- 'pending' | 'accepted' | 'declined'
created_at      timestamptz DEFAULT now()
```

### Table: `push_subscriptions`
```sql
id              uuid PRIMARY KEY DEFAULT gen_random_uuid()
user_id         uuid REFERENCES profiles.id
endpoint        text
p256dh          text
auth            text
created_at      timestamptz DEFAULT now()
```

---

## V1 Folder Structure

```
ifede/
├── app/
│   ├── page.tsx                               ← waitlist landing page (pre-launch)
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (onboarding)/
│   │   └── setup/page.tsx
│   ├── (main)/
│   │   ├── discover/page.tsx
│   │   ├── matches/page.tsx
│   │   ├── chat/[matchId]/page.tsx
│   │   ├── wallet/page.tsx
│   │   └── profile/page.tsx
│   ├── admin/
│   │   └── page.tsx
│   ├── join/page.tsx
│   ├── api/
│   │   ├── paystack/
│   │   │   ├── webhook/route.ts
│   │   │   └── subscribe/route.ts
│   │   ├── flutterwave/
│   │   │   ├── webhook/route.ts
│   │   │   └── verify/route.ts
│   │   ├── referral/
│   │   │   ├── validate/route.ts
│   │   │   └── credit/route.ts
│   │   ├── verification/
│   │   │   └── submit/route.ts                ← woman submits selfie for review
│   │   └── push/
│   │       ├── subscribe/route.ts
│   │       └── send/route.ts
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── ui/
│   │   ├── PinkBtn.tsx
│   │   ├── Toast.tsx
│   │   ├── PhotoCard.tsx
│   │   ├── OnlineDot.tsx
│   │   ├── CoinBadge.tsx
│   │   └── InstallBanner.tsx
│   ├── notifications/
│   │   └── PushPermissionPrompt.tsx
│   ├── payments/
│   │   ├── PaymentMethodSelector.tsx
│   │   ├── SubscribePlans.tsx
│   │   └── CurrencyToggle.tsx
│   ├── referral/
│   │   ├── ReferralCard.tsx
│   │   └── ReferralDashboard.tsx
│   ├── profile/
│   │   ├── ProfileCard.tsx                    ← shows verified badge + founding member badge
│   │   ├── PhotoUpload.tsx
│   │   └── SelfieUpload.tsx                   ← selfie capture/upload for women
│   ├── discover/
│   │   └── ActivityBar.tsx                    ← "🟢 X online · Y joined today · Z matches today"
│   ├── chat/
│   │   ├── ChatBubble.tsx
│   │   ├── MessageInput.tsx
│   │   └── OutOfCoinsModal.tsx
│   └── wallet/
│       └── CoinPackGrid.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   └── server.ts
│   ├── paystack.ts
│   ├── flutterwave.ts
│   ├── push.ts
│   ├── referral.ts
│   ├── contact-filter.ts
│   └── coins.ts
├── types/index.ts
├── middleware.ts
├── next.config.js
├── public/
│   ├── manifest.json
│   ├── sw.js
│   └── icons/
│       ├── icon-192.png
│       ├── icon-512.png
│       └── apple-touch-icon.png
└── .env.local
```

---

## V1 App Screens & Routes

| Route | Screen | Auth | Notes |
|---|---|---|---|
| `/login` | Login | No | — |
| `/register` | Register | No | Reads `?ref=CODE` |
| `/setup` | Onboarding (5 steps) | Yes | Credits 50 coins |
| `/join` | Referral landing | No | Stores ref, redirects to /register |
| `/discover` | Browse profiles | Yes | Shows online count + new members |
| `/matches` | Matched users | Yes | — |
| `/chat/[matchId]` | Text chat | Yes | Coin or sub gated |
| `/wallet` | Coins + subscription | Yes | — |
| `/profile` | Profile + referral | Yes | Referral dashboard here |
| `/admin` | Admin dashboard | Yes | Admin flag only |

---

## 👑 Founding Member System

- First **500 users** to complete onboarding get `is_founding_member = true` automatically
- Checked by counting existing profiles on registration: `SELECT COUNT(*) FROM profiles`
- If count < 500 at time of signup → set `is_founding_member = true`
- Founding Members receive:
  - **500 bonus coins** on signup (instead of standard 50) — type: `signup_bonus`
  - **Permanent 👑 badge** visible on their profile card in discovery and chat
  - **"Founding Member #X"** shown on their own profile page
- Badge never expires — it is a permanent record of early adoption
- Counter shown on waitlist page: "X founding member spots remaining"

---

## 🪪 Selfie Verification System

### Purpose
Prevent fake female profiles — the single biggest trust issue in Nigerian dating apps.

### How It Works
```
Female user completes onboarding →
Prompted to upload selfie on a new step (Step 6, optional but encouraged):
  "Take a quick selfie to get a ✓ Verified badge.
   Verified profiles get 2× more matches."
        ↓
Selfie uploaded to Supabase Storage (selfie_url saved to profiles)
profiles.verification_status set to 'pending'
        ↓
Admin reviews in dashboard:
  - Sees profile photo vs selfie side by side
  - Approve → verification_status = 'verified'
  - Reject → verification_status = 'unverified', selfie_url cleared
        ↓
On approval:
  Push notification to user: "✅ Your profile is now verified!"
  Verified badge appears on profile card
```

### Verification Badge
- ✅ blue tick shown on profile card in discovery
- Shown in chat header next to name
- Shown on full profile view

### Discovery Filter
- Toggle on discover page: "Verified only 🔍"
- Filters to show only `verification_status = 'verified'` profiles
- Default: show all profiles

### Ranking Logic
- Verified profiles ranked higher in discovery feed (appear first)
- Unverified profiles still visible — just lower in the list

### Marketing Angle
> *"Every verified woman on Ifede has been selfie-checked. Love has arrived — and it is real.."*

### Male Profiles
- Men are **not** required to verify at launch
- Male verification can be added in V2 if needed

---

## 🚀 Pre-Launch Waitlist Page

### Route
`/` — the homepage before launch. Switches to the main app after launch day.

### What It Collects
- First name
- Gender (Man / Woman)
- Age range (18–22, 23–27, 28–32, 33–38, 39–45, 45+)
- Lagos area (Lekki, Yaba, Ikeja, Surulere, Victoria Island, Ajah, Ikorodu, Other)
- WhatsApp number (recommended — primary launch notification channel)
- Email address (optional — backup notification channel)

### ⚠️ Push Notifications Do NOT Work for Waitlist Users
Push notifications require:
1. The user to have visited the site and granted browser notification permission
2. A service worker registered on their device

Waitlist users have only filled a form — neither condition is met. Do NOT promise push notifications to waitlist users anywhere in the UI or copy.

**Launch notification method for waitlist users:**
- WhatsApp broadcast message to all numbers collected (primary)
- Email to all emails collected via Brevo or Mailchimp (both free tiers)
- Optional: Termii or Africastalking bulk SMS (₦5–₦15/SMS) for numbers without WhatsApp

Push notifications only begin working **after** a user signs up → completes onboarding → gets first match → grants permission via `PushPermissionPrompt`.

### Key Elements
- Live counter: reads real count from `waitlist` table in Supabase
- Founding Member banner: "X spots remaining — get 500 bonus coins"
- Progress bar toward 1,000 launch target
- Email field added (optional, backup channel)
- WhatsApp field marked as recommended not optional
- Share buttons (WhatsApp + X) on success screen with pre-written copy
- "What happens next" steps — wording says WhatsApp/email only, no mention of push

### Success Screen
- Founding Members (≤500): "Founding Member #X" gold badge + perks list
- Regular waitlist (>500): confirmation with share buttons and next steps
- Success copy: *"We'll send you a WhatsApp message [and an email] the moment Ifede launches in [area]"*

### Data Storage
- Saved to `waitlist` table in Supabase (real-time insert)
- Count fetched live from Supabase on page load
- WhatsApp numbers and emails used for manual outreach on launch day
- Gender ratio tracked to ensure balanced female/male seeding

### Launch Day Switch
- On launch day: update `/` to redirect to `/login`
- Keep waitlist data — use it for ongoing WhatsApp outreach and re-engagement

---

## 📊 "New Tonight" Activity Stats

Shown on the discovery page activity bar during Happy Hour (8PM–10PM) and throughout the day.

```
🟢 52 people online now  ·  🔥 18 joined today  ·  💞 14 matches today
```

**Queries (cached 5 minutes in Supabase Edge Function or middleware):**
- Online now: `SELECT COUNT(*) FROM profiles WHERE last_seen > now() - interval '15 minutes'`
- Joined today: `SELECT COUNT(*) FROM profiles WHERE created_at > current_date`
- Matches today: `SELECT COUNT(*) FROM matches WHERE matched_at > current_date`

During Happy Hour (8–10PM): show stats prominently at top of discovery page
Outside Happy Hour: show as smaller subtle bar

---

## 🚫 Out-of-Coins Modal Spec

Triggered when a user with 0 coins tries to like, message, or request coins.

### Headlines
- Like attempt: *"❤️ Like [Name] — you're out of coins"*
- Message attempt: *"💬 [Name] is waiting for your reply"*

### Three Paths

**Path 1 — Subscribe (primary, large pink button)**
> "💳 Subscribe — Unlimited messages from ₦970"
> Opens SubscribePlans inline, weekly pre-selected

**Path 2 — Refer a Friend (secondary, outlined button)**
> "🎁 Refer a Friend — You both get 50 free coins instantly"
> Tapping opens native share sheet with pre-written message:
> *"Hey! Join me on Ifede — Nigeria's relationship app where love has arrived. No number sharing until you're ready. We both get 50 free coins: ifede.com.ng/join?ref=CODE"*
> After share: *"🎉 Link shared! You'll get 50 coins as soon as your friend joins."*
> If pending referral exists: *"⏳ 1 friend clicked but hasn't joined. Nudge them!"*

**Path 3 — Buy Coins (tertiary, small text link)**
> "🪙 Or top up — 100 coins for ₦500"
> Routes to wallet coin pack section

### Dismiss
- Tap outside or X to close
- Never trap the user

### Props
```typescript
interface OutOfCoinsModalProps {
  isOpen: boolean
  onClose: () => void
  matchName?: string
  profileName?: string
  trigger: 'message' | 'like' | 'coin_request'
  referralCode: string
  pendingReferrals: number
}
```

---

## 🔗 Referral System Logic

```
ifede.com.ng/join?ref=CODE
        ↓
/join page: stores CODE in localStorage → redirects to /register
        ↓
/register: reads CODE from localStorage after signup
→ POST /api/referral/validate
→ creates referrals record
→ both users credited 50 coins (signup_bonus)
→ signup_coins_paid = true
        ↓
Referred user subscribes any plan
→ POST /api/referral/credit
→ referrer gets 100 coins (referral_bonus)
→ sub_coins_paid = true (idempotency)
```

**Referral code generation:** nanoid (8 chars, URL-safe), generated on profile creation
**Abuse prevention:** `referred_id` UNIQUE constraint — one referral per new user

---

## 🔔 V1 Push Notifications

| Trigger | Notification |
|---|---|
| Signup completed (any time) | "💞 Welcome to Ifede [Name]! Love has arrived — browse profiles and start connecting. Tonight at 8PM is Happy Hour!" |
| Someone likes you | "❤️ Someone likes you on Ifede — check your matches!" |
| Mutual match | "💞 Love has arrived — you matched with [Name]! Say hello." |
| New message | "💬 [Name] sent you a message on Ifede" |
| Coins received (gift) | "🪙 [Name] sent you [amount] coins!" |
| Coin request received | "🎁 [Name] is requesting coins from you" |
| Referral signed up | "🎉 [Name] joined via your link! +50 coins added." |
| Referral subscribed | "🏆 Your referral subscribed! +100 coins added." |
| Free coins low (10 left) | "🔔 10 free coins left. Subscribe to keep chatting on Ifede." |
| Free coins exhausted | "💬 [Name] is waiting. Subscribe from ₦970 to reply." |
| Subscription expiring 24h | "⏰ Your Ifede access expires tomorrow — renew now" |
| Subscription expired | "🔒 Subscription ended. Renew to keep chatting." |
| Happy Hour start (daily 8PM) | "🔥 Love has arrived — [X] singles are online right now on Ifede!" |
| Happy Hour reminder (daily 9PM — non-openers only) | "⏰ 1 hour left of Happy Hour — [X] people are connecting right now. Open Ifede!" |

**Permission timing:** Ask after first match — never on first open

---

## 🔐 V1 Security Rules

### Contact Sharing Detection (`lib/contact-filter.ts`)
Blocked patterns:
- Nigerian phones: `(\+?234|0)[7-9][01]\d{8}`
- WhatsApp: `whatsapp|wa\.me`
- Snapchat: `snapchat|snap:`
- Instagram: `instagram|insta|@[a-zA-Z0-9._]+`
- Telegram: `telegram|t\.me`
- Raw digits: 10–11 consecutive digits

**Behaviour:** Block → warning toast → increment `strike_count` → 3 strikes = `is_banned = true`

**Limitation (known):** Determined users can circumvent with text tricks ("zero eight zero..."). This is acceptable at launch — manual review handles edge cases at small scale.

### Row Level Security
- Users own their own data only
- Discovery: read others, no edit
- Messages: match participants only
- Admin: server-side `is_admin` check
- Service role key: API routes only, never frontend

### Webhook Security
- Paystack: HMAC-SHA512 with secret key
- Flutterwave: hash verification with webhook secret
- Both: reject unverified requests with 401

---

## 🏗️ V1 — 8-Session Build Plan

---

### SESSION 1 — Project Setup & Auth
**Tool:** Gemini Flash
**Status:** `[x] Complete`

**Deliverables:**
- Full Next.js 14 folder structure (V1 only)
- Supabase tables: all 9 V1 tables with RLS policies
- `lib/supabase/client.ts` and `lib/supabase/server.ts`
- `types/index.ts` — TypeScript interfaces for all 9 tables
- `middleware.ts` — auth guard + onboarding redirect + banned user redirect
- `/login` page — email + password, dark theme, brand colours
- `/register` page — reads `?ref=CODE` from URL, stores in localStorage
- `/join/page.tsx` — reads `?ref=CODE`, stores in localStorage, redirects to /register
- `.env.local` variables list

**npm install:**
```bash
npx create-next-app@latest ifede --typescript --tailwind --app
cd ifede
npm install @supabase/supabase-js @supabase/ssr date-fns clsx nanoid
```

**Supabase SQL to run:**
All 9 tables listed in V1 Database Schema above — run in Supabase SQL editor

**Session Notes:**
```
Database tables configured in Supabase. Login, Register, Join, and authentication guard middleware compiled successfully.
```

---

### SESSION 2 — Onboarding + Photo Upload + Free Coins + Referral Code
**Tool:** Gemini Flash
**Status:** `[x] Complete`

**Deliverables:**
- 5-step onboarding at `/setup`:
  - Step 1: Gender (male / female)
  - Step 2: First name
  - Step 3: Age (18+ validation)
  - Step 4: City (text input — Lagos pre-filled as suggestion)
  - Step 5: Photo upload (up to 3 photos, preview + remove)
  - Step 6 (women only): Selfie upload for verification (optional but encouraged with "get 2× more matches" prompt) → `selfie_url` saved, `verification_status = 'pending'`
- On profile creation:
  - Check `SELECT COUNT(*) FROM profiles` — if < 500 → set `is_founding_member = true`
  - Founding Member: credit **500 coins** (type: `signup_bonus`)
  - Regular user: credit **50 coins** (type: `signup_bonus`)
  - Set `free_coins_claimed = true`
  - Generate `referral_code` via nanoid (8 chars)
  - If `referred_by` in localStorage → call `/api/referral/validate`
- Send welcome push notification: *"💞 Welcome to Ifede [Name]! Love has arrived — browse profiles and start connecting. Tonight at 8PM is Happy Hour!"*
- Redirect to `/discover`
- Progress bar across all steps

**Session Notes:**
```
Added 5-step (6 for women) onboarding wizard. Photo uploads and selfie validation are routed to Cloudinary server-side storage via /api/upload.
```

---

### SESSION 3 — Profile Discovery Page
**Tool:** Gemini Flash
**Status:** `[x] Complete`

**Deliverables:**
- `/discover` page fetching opposite-gender profiles from Supabase
- **`ActivityBar` component** at top of discovery page:
  - "🟢 [X] online now · 🔥 [Y] joined today · 💞 [Z] matches today"
  - Data from cached Supabase queries (5 min cache)
  - Prominent during Happy Hour (8–10PM), subtle bar otherwise
- Profile cards now show:
  - ✅ Verified badge if `verification_status = 'verified'`
  - 👑 Founding Member badge if `is_founding_member = true`
  - Blurred photos until match
- "Verified only" filter toggle on discovery page
- Verified profiles ranked first in discovery feed
- Profile cards:
  - Photo strip (blurred with CSS `filter: blur(9px)` until matched)
  - Name (hidden if blurred), age, city, bio, interests chips, online dot
  - "BLURRED" badge on unmatched photo strip
  - "MATCHED ✓" badge when matched
- Like button:
  - Subscribed → free, no coin deduction
  - Free user, coins ≥ 2 → deduct 2 coins, write `spent_like` to ledger
  - Free user, coins < 2 → show `OutOfCoinsModal` (trigger: `'like'`, profileName: profile.name)
- Coin balance shown in top navigation bar
- Pagination: 20 profiles per page, "Load more" button
- Banned users: show "Account Suspended" page, redirect from middleware

**Session Notes:**
```
Discovery feed implemented. Photo blurring classes and verified-only toggle filter added. Liking is wired to centralized deductCoins transactional helper in lib/coins.ts.
```

---

### SESSION 4 — Likes, Matching + Referral Validation Route
**Tool:** Gemini Flash
**Status:** `[x] Complete`

**Deliverables:**
- Like writes to `likes` table (coin deduction handled in Session 3)
- Mutual like detection on every like → check if reverse like exists → create `matches` record
- Match toast: "💞 You matched with [Name]!"
- Trigger push notification to both users on match (call `/api/push/send`)
- `PushPermissionPrompt` component shown after first match:
  - *"Turn on notifications so you never miss a message from [Name]"*
  - On allow: registers service worker push subscription → POST `/api/push/subscribe`
- `/matches` page:
  - All matches listed with unblurred photos, name, city, online status
  - "Chat" button per match → `/chat/[matchId]`
- `/api/referral/validate` route:
  - Validates referral code exists in `profiles` table
  - Creates `referrals` record
  - Credits 50 coins to both referrer and new user
  - Sets `signup_coins_paid = true`
  - Idempotency: skip if `referrals` record for `referred_id` already exists

**Session Notes:**
```
Likes, match record inserts, and mutual like checks are operational. Proceeding to build Matches page feed UI and push permission components.
```

---

### SESSION 5 — Subscriptions (Paystack NGN + Flutterwave USD)
**Tool:** Gemini Flash
**Status:** `[x] Complete`

**Deliverables:**
- `CurrencyToggle` component: "I'm in Nigeria 🇳🇬 / I'm outside Nigeria 🌍"
- `SubscribePlans` component:
  - NGN mode: 3 Paystack plan cards (Daily ₦970 / Weekly ₦4,500 / Monthly ₦14,000), Weekly badge: "Popular"
  - USD mode: 3 Flutterwave plan cards ($1 / $5 / $15)
- Paystack inline payment integration for NGN
- Flutterwave inline payment for USD
- `/api/paystack/subscribe` route:
  - Verify payment via Paystack API
  - Write to `subscriptions` table (currency: NGN, provider: paystack)
  - Calculate `expires_at` based on plan (daily +1 day, weekly +7, monthly +30)
- `/api/flutterwave/verify` route for USD subscription:
  - Verify transaction via Flutterwave API
  - Write to `subscriptions` (currency: USD, provider: flutterwave)
- `isSubscribed(userId)` helper in `lib/coins.ts`:
  - Checks `subscriptions` for active + non-expired record from either provider
- After subscription confirmed → call `/api/referral/credit`:
  - Check if `referred_by` exists and `sub_coins_paid = false`
  - Credit 100 coins to referrer
  - Set `sub_coins_paid = true`
- `/api/paystack/webhook` route:
  - HMAC-SHA512 verification
  - `charge.success` → activate subscription, set `expires_at`
- `/api/flutterwave/webhook` route:
  - Hash verification
  - `charge.completed` → activate USD subscription
  - Idempotency check on `payment_ref`
- Subscription badge on profile page (to be displayed when profile is constructed in Session 7)
- Subscribed users: like + message for free (no coin deduction)

**Session Notes:**
```
Paystack and Flutterwave checkout flows, inline scripts loading, backend validation APIs, and secure webhooks (HMAC signature for Paystack, verification hash for Flutterwave) are fully implemented. Referral credit routing on subscription works correctly.
```

---

### SESSION 6 — Text Chat + Out-of-Coins Modal + Contact Filter
**Tool:** Gemini Flash
**Status:** `[x] Complete`

**Deliverables:**
- `/chat/[matchId]` page
- Chat header: match name, unblurred photo, online status
- Messages fetched from `messages` table filtered by `match_id`
- Supabase Realtime subscription for live incoming messages
- `MessageInput` component with send logic:
  - Subscribed → send free
  - Not subscribed, `coin_balance >= 5` → deduct 5 coins (`spent_message`), send
  - Not subscribed, `coin_balance < 5` → show `OutOfCoinsModal` (trigger: `'message'`, matchName: match.name)
- `OutOfCoinsModal` component (full spec in modal section above):
  - Path 1: Subscribe → opens `SubscribePlans`
  - Path 2: Refer → opens native share sheet with pre-written WhatsApp/X message
  - Path 3: Buy coins → navigates to `/wallet`
  - Shows pending referral count if applicable
  - Soft dismiss (tap outside or X)
- `lib/contact-filter.ts` — full regex library
- Contact filter runs client-side in `MessageInput` before send (instant feedback)
- Contact filter double-checked server-side in message insert API route
- Blocked message: warning toast "⚠️ Sharing contact details is not allowed"
- `strike_count` incremented on blocked message
- 3 strikes → `is_banned = true` → user sees suspended screen on next action
- Push notification to recipient on new message: "💬 [Name] sent you a message" (Push trigger hook added to route, full service worker notification runs in Session 8)
- Low coin warning toast at 10 coins remaining
- Message timestamps (formatted with date-fns)

**Session Notes:**
```
Realtime chat channels with auto-scrolling bubble list, XHR/API message integrations, client-side input warning, and server-side strike accumulation filters (automatic bans on 3 strikes) are fully implemented.
```

---

### SESSION 7 — Wallet + Coin Purchases + Referral Dashboard
**Tool:** Gemini Flash
**Status:** `[x] Complete`

**Deliverables:**
- `/wallet` page with three sections:

**Section 1 — Balance & Subscription:**
- Coin balance display (large number)
- Subscription status: plan name + expiry date, or "Not subscribed" with subscribe CTA
- "Manage Subscription" button → opens `SubscribePlans`

**Section 2 — Buy Coins:**
- `CoinPackGrid`: 4 coin pack cards with NGN + USD pricing
- `PaymentMethodSelector`:
  - Card / Bank Transfer / OPay / PalmPay / Kuda / USSD / Mobile Money / International Card
- Flutterwave inline checkout initialised with selected method + amount
- `/api/flutterwave/verify` verifies coin purchases
- `lib/coins.ts` helpers:
  - `creditCoins(userId, amount, type, ref, provider)`
  - `deductCoins(userId, amount, type, ref)`
- Balance updates immediately after purchase
- Push: "🪙 [amount] coins added to your wallet!"

**Section 3 — Referral Dashboard (`ReferralDashboard` component):**
- Your referral link: `ifede.com.ng/join?ref=CODE`
- Copy link button
- Share to WhatsApp button (pre-filled)
- Share to X button (pre-filled)
- Stats: Total friends referred / Total coins earned from referrals
- Breakdown: X from signups (×50 coins) + Y from subscriptions (×100 coins)

**Coin ledger history:**
- List of all `coin_ledger` entries for current user
- Type label, amount (+ or −), date

**Coin request from matches (subscription required):**
- List of matched users with "Request" button
- Writes to `coin_requests` table
- Realtime listener for incoming requests → Accept / Decline UI
- Accept → `creditCoins` recipient, `deductCoins` sender
- Push on gift received and coin request received

**Session Notes:**
```
Wallet dashboard, CoinPackGrid, PaymentMethodSelector, Flutterwave coin purchase checkouts, coin ledger history,
coin request system (send/accept/decline between matches), profile page with founding member + subscription badges,
and ReferralDashboard (copy link, WhatsApp/X share, referral stats) all implemented. Build compiles successfully.
```

---

### SESSION 8 — PWA + Push Notifications + Admin + Happy Hour
**Tool:** Antigravity
**Status:** `[x] Complete`

**Deliverables:**

**PWA:**
- `next-pwa` configured in `next.config.js`
- `public/manifest.json` (name: Ifede, theme: #08010f, pink accent #f0a0b0)
- Icons: 192×192, 512×512, apple-touch-icon
- Service worker: offline splash + push event listener + notification click handler
- Install banner component: appears 3s after first visit, "Install" + "Maybe Later", dismissed state in localStorage
- PWA Lighthouse score ≥ 90

**Push Notifications:**
- Generate VAPID keys: `npx web-push generate-vapid-keys` → add to `.env.local`
- `lib/push.ts`: `sendPushNotification(userId, title, body, url?)` helper
- `/api/push/subscribe` route: saves subscription object to `push_subscriptions` table
- `/api/push/send` route: internal trigger, calls `sendPushNotification`
- `PushPermissionPrompt` component: shown after first match
- Service worker push event: displays notification, click → opens correct URL
- All V1 push triggers wired (match, message, coins, referral, subscription expiry)

**Welcome Push (on signup completion):**
- Triggered immediately when onboarding is complete (end of Session 2 flow)
- Sent via `/api/push/send` after profile creation
- Message: *"💞 Welcome to Ifede [Name]! Browse profiles and start connecting. Tonight at 8PM is Happy Hour — come back and see who's online!"*
- Only sent if user has granted push permission (check `push_subscriptions` table)
- Note: push permission is usually granted after first match — so this push fires for users who permitted early. For others it fires after they grant permission if onboarding triggers it

**Happy Hour (daily 8PM push):**
- Supabase Edge Function cron — runs daily at 8PM WAT (19:00 UTC)
- Counts `is_online = true` profiles in last 30 minutes
- Sends push to ALL users with push subscriptions:
  > "🔥 Love has arrived — [X] singles are online right now on Ifede!"
- If online count < 10: send fixed text "🔥 Ifede Happy Hour starts now — come connect! Love has arrived."

**Happy Hour Reminder (daily 9PM — non-openers only):**
- Supabase Edge Function cron — runs daily at 9PM WAT (20:00 UTC)
- Fetches all users with push subscriptions
- Filters OUT users who opened the app between 8PM and 9PM (check `profiles.updated_at` or a separate `last_seen` field)
- Sends only to users who have NOT opened since the 8PM push:
  > "⏰ 1 hour left of Happy Hour — [X] people are connecting right now. Open the app!"
- Add `last_seen` column to `profiles` table: `timestamptz`, updated on every authenticated request via middleware

**Subscription Expiry Cron:**
- Supabase Edge Function — runs hourly
- Sets `is_active = false` on subscriptions past `expires_at`
- Sends renewal reminder push 24h before expiry:
  > "⏰ Your Ifede access expires tomorrow — renew now"
- Sends expired push when subscription lapses:
  > "🔒 Your subscription has ended. Renew to keep chatting."

**Admin Dashboard (`/admin`):**
- Protected by `profiles.is_admin = true` server-side check
- Users table: name, gender, city, subscription status, coin balance, strike count, ban status, founding member status, verification status
- Ban / unban action per user
- Flagged users view: `strike_count >= 3`
- **Selfie Verification Queue:**
  - Lists all profiles with `verification_status = 'pending'`
  - Shows profile photo + selfie side by side
  - Approve button → `verification_status = 'verified'`, push sent to user
  - Reject button → `verification_status = 'unverified'`, selfie_url cleared
- **Waitlist view:** see all waitlist signups, gender ratio, area breakdown
- Basic search/filter by name, gender, city

**Security + RLS Audit:**
- Verify all 9 tables have correct RLS policies
- Rate limiting: message send (30/min), like (50/hr), coin request (5/hr)
- Input sanitisation: bio, city, message content
- Webhook signature verification confirmed for Paystack + Flutterwave
- End-to-end tests:
  - Register with referral → both get 50 coins
  - Referred user subscribes → referrer gets 100 coins
  - NGN subscription via Paystack
  - USD subscription via Flutterwave
  - Buy coins via OPay/PalmPay/card
  - OutOfCoinsModal: all 3 paths work (message + like triggers)
  - Push notification received on locked phone
  - Happy Hour push fires at 8PM
- Hetzner VPS + Coolify deployment
- Custom domain + SSL
- Final Lighthouse: Performance ≥ 85, PWA ≥ 90, Accessibility ≥ 85

**npm install:**
```bash
npm install next-pwa web-push
npm install --save-dev @types/web-push
npm install flutterwave-node-v3
```

**Session Notes:**
```
PWA manifest, custom service worker (push + notificationclick handlers), PWA install banner (beforeinstallprompt,
3s delay, localStorage dismiss state), and ServiceWorkerRegistrar all implemented. web-push library integrated
with sendPushNotification and broadcastPushNotification helpers in lib/push.ts. Push subscription API at
/api/push/subscribe saves credentials per user. PushPermissionPrompt updated to register real SW subscription
and POST keys to backend. Match push notifications wired into /api/like/route.ts. Message push wired into
/api/chat/messages/route.ts. Three cron endpoints created: /api/cron/happy-hour-start (8PM broadcast),
/api/cron/happy-hour-reminder (9PM non-openers only), and /api/cron/subscription-expiry (hourly sweep with
24h warning + expiry notifications). Admin dashboard at /admin with server-side is_admin guard, overview stats,
selfie verification queue (side-by-side photo vs selfie, approve/reject), user moderation table (search, filter,
ban/unban), flagged users tab (strike_count ≥ 3), and waitlist view with gender ratio + area breakdown.
Build: ✅ 0 errors — 39 routes (15 static + 24 dynamic API) compiled successfully.
Manual step required: Run `npx web-push generate-vapid-keys` and add NEXT_PUBLIC_VAPID_PUBLIC_KEY,
VAPID_PRIVATE_KEY, VAPID_EMAIL, and CRON_SECRET to .env.local before deploying.
```

---

## V1 Package List

```bash
# Session 1
npx create-next-app@latest ifede --typescript --tailwind --app
npm install @supabase/supabase-js @supabase/ssr date-fns clsx nanoid

# Session 8
npm install next-pwa web-push flutterwave-node-v3
npm install --save-dev @types/web-push
```

---

## 🚦 How to Use This Document (V1)

**At the start of every session:**
1. Copy everything from the top of the document down to the end of the V1 section
2. Paste into Gemini Flash (Sessions 1–7) or Antigravity (Session 8)
3. Add: *"Now complete V1 Session [X] as described above."*

**At the end of every session:**
1. Change status: `[ ] Not Started` → `[x] Complete`
2. Fill Session Notes with errors, decisions, or deviations
3. Save the file

**Status key:**
- `[ ] Not Started`
- `[~] In Progress`
- `[x] Complete`
- `[!] Has Issues — see notes`

---

---

# 🔜 VERSION 2 — ENGAGEMENT
> **Build after:** V1 is live with 500+ weekly active users
> **Goal:** Deepen engagement and daily retention
> **Tool:** Antigravity (all sessions — complex real-time features)

## V2 Features to Add
- Voice calls (Agora 1-to-1, 10 coins/min)
- Video calls (Agora 1-to-1, 20 coins/min)
- Per-minute coin deduction with auto-end at 0 coins
- Call buttons appear in chat header
- `CallBar` component in chat
- Better moderation tools in admin (manual message review)
- Campus ambassador tracking (referral source tags)
- Happy Hour automation improvements (dynamic messaging based on user count)

## V2 New coin_ledger types
- `spent_call` — voice and video call deductions

## V2 New Environment Variables Needed
```env
AGORA_APP_ID=         # already in .env.local from setup
AGORA_APP_CERTIFICATE=
```

## V2 New npm Packages
```bash
npm install agora-rtc-sdk-ng
```

## V2 Session Plan (2 sessions)

### V2 SESSION 1 — Voice & Video Calls
**Tool:** Antigravity
**Status:** `[ ] Not Started`
- `/api/agora/token` route: secure RTC token generation
- `lib/agora.ts`: channel join, audio/video publish and subscribe
- Voice call component: mute, end, real-time coin deduction
- Video call component: local + remote video, mute, end, deduction
- Call buttons in chat header (voice 📞 video 📹)
- Auto-end call with 10s warning when coins hit 0
- `coin_ledger` entry on call end

**Session Notes:**
```
[Add notes here]
```

### V2 SESSION 2 — Moderation + Admin Improvements
**Tool:** Antigravity
**Status:** `[ ] Not Started`
- Message review queue in admin (flagged/blocked messages visible)
- Manual ban with reason field
- Ambassador tag on referral source (track which campaign drove signup)
- Referral leaderboard in admin: top referrers by signups and subscription conversions

**Session Notes:**
```
[Add notes here]
```

---

---

# 🔮 VERSION 3 — ECONOMY
> **Build after:** V2 is live + legal review of withdrawal model completed
> **Goal:** Full coin economy with cash withdrawals and live streaming
> **Tool:** Antigravity (all sessions)

## ⚠️ Legal Note Before Building V3
Before building withdrawals, consult a Nigerian fintech/tech lawyer on:
- Whether the coin withdrawal model constitutes a stored-value system under CBN regulations
- Whether you need a Payment Service Provider licence
- How to frame coins as "rewards" not "savings" in your terms of service

## V3 Features to Add
- Coin withdrawal to Nigerian bank account (Paystack Transfer API)
- Bank account verification (Paystack account name lookup)
- Admin withdrawal approval queue
- Withdrawal share card (viral growth on every payout)
- Live streaming (Agora LiveBroadcasting mode)
- Gift economy on live (heart/star/fire/crown/diamond)
- Live discovery feed
- Live notifications to matched connections

## V3 New Tables
```sql
-- withdrawal_requests
id, user_id, coin_amount, cash_amount, bank_name,
account_number, account_name, status, paystack_transfer_ref,
share_card_shown, created_at

-- lives
id, host_id, agora_channel, title, status,
viewer_count, total_coins_earned, started_at, ended_at

-- live_gifts
id, live_id, sender_id, gift_type, coin_amount, created_at
```

## V3 New coin_ledger types
- `withdrawal` — coins deducted on withdrawal request
- `spent_live_start` — 20 coins to start a live
- `spent_gift` — coins spent gifting on a live
- `gift_received_live` — coins earned by host from gifts

## V3 Withdrawal Share Card Flow
```
Admin approves withdrawal →
Paystack Transfer API called →
transfer.success webhook fires →
Push: "💸 Your withdrawal has been processed!" →
User opens app → WithdrawalShareCard shown:

  💸 I just withdrew ₦2,500 from Ifede — where love has arrived!
  Join with my link and we both get 50 bonus coins 🪙
  ifede.com.ng/join?ref=CODE

  [Share to WhatsApp] [Share to X] [Copy Link]
  "You've referred X friends and earned Y coins 🎉"
```

## V3 Gift Types
| Gift | Animation | Cost |
|---|---|---|
| ❤️ Heart | Flying hearts | 10 coins |
| ⭐ Star | Star burst | 50 coins |
| 🔥 Fire | Flame animation | 100 coins |
| 👑 Crown | Crown drop | 500 coins |
| 💎 Diamond | Diamond shower | 1,000 coins |

## V3 Session Plan (3 sessions)

### V3 SESSION 1 — Withdrawal System
**Tool:** Antigravity
**Status:** `[ ] Not Started`
- Withdrawal form: Paystack bank list, account verification, confirm
- `/api/paystack/withdraw` route
- Admin withdrawal approval queue
- Paystack Transfer API integration
- Webhook: transfer.success / transfer.failed
- Withdrawal share card component
- Push on approval + failure

**Session Notes:**
```
[Add notes here]
```

### V3 SESSION 2 — Live Streaming
**Tool:** Antigravity
**Status:** `[ ] Not Started`
- Agora LiveBroadcasting mode (host + audience)
- `/api/agora/live-token` route (host/audience roles)
- LiveHost, LivePlayer, GiftPanel, GiftAnimation, LiveEndSummary components
- `/live` discovery feed + `/live/[liveId]` + `/live/start`
- Supabase Realtime for gift animations and viewer count
- Live tab (5th nav item) with red dot for active connections
- Push to matched connections when someone goes live
- Push to viewers when live ends with chat CTA

**Session Notes:**
```
[Add notes here]
```

### V3 SESSION 3 — Security Audit + Full QA
**Tool:** Antigravity
**Status:** `[ ] Not Started`
- Full RLS audit (all tables including V3)
- Withdrawal fraud prevention (rate limit, manual review threshold)
- Live streaming abuse prevention (cost gate + admin kill switch)
- End-to-end: withdrawal → admin approve → bank transfer → share card → viral loop
- End-to-end: go live → connections notified → viewer gifts → host earns → live ends → viewers notified
- Final Lighthouse audit

**Session Notes:**
```
[Add notes here]
```

---

---

## 🗒️ Global Decisions Log

| Date | Decision | Reason |
|---|---|---|
| — | Waitlist page built before app | Warm audience at launch — no cold start problem |
| — | Founding Member: first 500 users | Exclusivity + 500 bonus coins drives early signups and word of mouth |
| — | Selfie verification for women only (manual) | Biggest trust issue in Nigerian dating apps — verified badge is a marketing differentiator |
| — | Men not verified at launch | Reduces friction — add male verification in V2 if needed |
| — | Verified profiles ranked higher in discovery | Incentivises women to verify — better experience for men |
| — | "New Tonight" stats on discovery page | Social proof — perceived activity drives real activity |
| — | App named Ifede | Yoruba for "love has arrived" — meaning does the marketing, clean Google search, no competing app, crown badge already aligns with royal feel |
| — | Tagline: "Love has arrived in Lagos" | Flows from the name meaning, works for every piece of marketing copy and every notification |
| — | Email field added to waitlist (optional) | Backup channel for users who miss WhatsApp broadcast |
| — | WhatsApp marked recommended not optional on waitlist | Primary outreach channel — Nigerians trust WhatsApp far more than email |
| — | Waitlist collects WhatsApp numbers | Enables direct manual outreach before launch |
| — | Launch target: 1,000 waitlist signups | Shown as progress bar on waitlist — creates shared goal |
| — | Welcome push sent on signup | Orients new users immediately + sets expectation for 8PM Happy Hour |
| — | 9PM Happy Hour reminder to non-openers only | Avoids annoying active users with a second push, targets only those who missed Happy Hour |
| — | `last_seen` field on profiles | Used by 9PM cron to identify users who have not opened since 8PM push |
| — | App available 24/7, Happy Hour is notification only | Restricting access would cause immediate uninstalls — Happy Hour creates spikes not walls |
| — | Launch in Lagos only | Density over scale — 500 users in one city feels alive |
| — | Seed women first | Men follow women — quality female base drives male subscriptions |
| — | Happy Hour 8PM daily push | Creates simultaneous activity from small user base |
| — | Show online count on discovery | Social proof increases perceived platform activity |
| — | Withdrawals moved to V3 | Avoids attracting money-seekers over relationship-seekers at launch |
| — | Voice/video calls moved to V2 | Reduces launch complexity and Agora cost risk at small scale |
| — | Live streaming moved to V3 | Agora costs unprofitable below 1,000 active users |
| — | Legal review before V3 | Coin withdrawal model may have CBN compliance requirements |
| — | 50 free coins on signup | Hook users before paywall — converts better mid-conversation |
| — | 3-path OutOfCoinsModal | Subscribe / refer / buy — gives user agency, converts better than hard wall |
| — | Like = 2 coins, message = 5 coins | Enough friction to drive subscription, not enough to kill discovery |
| — | Paywall mid-chat with match name | Personalised CTA converts far better than cold paywall |
| — | Referral: 50 coins signup + 100 on subscription | Two-stage reward incentivises quality referrals |
| — | Paystack for NGN subscriptions | Best recurring billing in Nigeria |
| — | Flutterwave for coins + USD | OPay, PalmPay, USSD, international cards — full Nigerian + diaspora coverage |
| — | Blurred photos until mutual match | Privacy + consent + curiosity |
| — | Push permission after first match | Context-aware prompt converts better |
| — | web-push self-hosted | No Firebase/OneSignal dependency |
| — | nanoid for referral codes | Short, URL-safe, no collision |
| — | `/join` stores ref in localStorage | Survives navigation to /register |
| — | `referred_id` UNIQUE constraint | One referral record per new user — prevents abuse |
| — | `sub_coins_paid` flag | Referrer bonus paid only once per referred user |
| — | Contact filter known limitation | Regex catches beginners; manual review handles edge cases at small scale |

---

*Last updated: Session 0 — Rebranded to Ifede (Yoruba: "love has arrived"). Domain: ifede.com.ng. Tagline: "Love has arrived in Lagos." All references, notification copy, share copy, and brand language updated throughout. Final planning complete. Ready to deploy waitlist and begin V1 Session 1.*
