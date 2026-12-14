# Razorpay setup: subscription payments

ChatNexGen uses Razorpay to take payment for **SaaS subscriptions**: a new tenant paying at signup, and renewals from the Subscription page or the login page. The code is already in place. This guide covers what you set up in Razorpay and in ChatNexGen, and how to test it before you go live.

Clinic patients paying for appointments is **not** built. Razorpay handles only ChatNexGen's own subscription billing.

---

## How it works

```
Browser                         ChatNexGen server                    Razorpay
───────                         ─────────────────                    ────────
Signup / Subscription / Login
  │ POST /api/billing/checkout      (signup)
  │ POST /api/billing/renewal       (signed in)
  │ POST /api/billing/renewal/login (expired account)
  │ ──────────────────────────────► prices the plan (paise), applies any promo,
  │                                 saves a BillingPayment row ──── POST /v1/orders ─►
  │ ◄── { keyId, orderId, amount }                                  ◄── order_id ────
  │
  │ opens Razorpay Checkout (checkout.js) ───────────────────────────────────────────►
  │ ◄──────────────────────── razorpay_payment_id, razorpay_order_id, razorpay_signature
  │
  │ POST /api/billing/razorpay/verify
  │ ──────────────────────────────► HMAC-SHA256(order_id|payment_id, key secret)
  │                                 → marks paid once, activates the account
  │
  │                                 POST /api/billing/razorpay/webhook ◄── payment.captured /
  │                                 checks X-Razorpay-Signature,             order.paid /
  │                                 records X-Razorpay-Event-Id once,        payment.failed
  │                                 confirms the same payment if the browser closed
```

- **The amount always comes from the server.** The browser sends only the plan id and the promo code text. Prices are in `src/lib/billing/plans.ts`: Self-Managed (`starter`) ₹1,499 and Fully Managed (`managed`) ₹1,999 per month. `TEST_PRICE_PAISE` there must stay `null` in production. Custom is sold manually.
- **The browser callback and the webhook can both arrive.** Whichever comes first marks the payment paid. The other does nothing, because the update only applies to a payment that is not already `paid`.
- **The webhook is idempotent.** Each `X-Razorpay-Event-Id` is stored in `BillingWebhookEvent`, and a repeat delivery returns `200 { duplicate: true }`. If processing fails, the event row is removed so that Razorpay's retry gets processed.
- **Each signature is checked with a constant-time compare** against every configured secret. Switching keys between Super Admin and `.env` therefore never rejects a payment that is already in flight.

| Piece | File |
|---|---|
| Orders API + signature checks | `src/lib/billing/razorpay.ts` |
| Checkout, renewal, confirmation, webhook logic | `src/server/services/billing.service.ts` |
| Key storage (Super Admin, encrypted) + env fallback | `src/server/services/payment-gateway.service.ts` |
| Routes (kernel `createHandler` / `createRawHandler`) | `src/server/controllers/billing.controller.ts`, `src/app/api/billing/**` |
| Checkout.js loader + React hook | `src/components/billing/use-razorpay-checkout.ts` |
| Signup payment step | `src/components/auth/signup-checkout.tsx` |
| Renew from the login page | `src/components/auth/renewal-dialog.tsx` |
| Renew while signed in | `src/app/(dashboard)/subscription/page.tsx` |
| Admin key settings + webhook status | Super Admin → Integrations → Razorpay |
| Payment list + invoices | Super Admin → **Payments** (sidebar); tenant: **/subscription → Payments & invoices** |
| Tables | `BillingPayment`, `BillingWebhookEvent`, `PromoCode`, `PromoRedemption` (migration `20261128000000_billing_promo_offers`) |

---

## Step 1: Create a Razorpay account and complete KYC

1. Sign up at <https://dashboard.razorpay.com/signup> with the business email for **SAP DigiTech Solutions**.
2. You can start in **Test mode** right away. Test mode uses no real money, and you need it for Steps 2 to 6.
3. To take real money, complete **Activation (KYC)** in the dashboard. You will need:
   - the business type and PAN (business PAN, or personal PAN for a sole proprietor)
   - GSTIN (if registered) and business proof
   - a bank account for settlements
   - the website URL, with visible **Privacy Policy, Terms, Refund/Cancellation, Contact** and **Pricing** pages. Razorpay checks these. The site has `/privacy-policy`. Make sure terms, refund and contact pages exist and are linked in the footer.
4. Live mode is enabled after Razorpay approves the KYC, usually within a few working days.

> **Test vs live.** The dashboard has a Test/Live toggle at the top. Keys, orders, payments and webhooks are separate for each mode. A `rzp_test_…` key never moves real money. A `rzp_live_…` key always does.

## Step 2: Generate API keys

1. Switch the dashboard to **Test mode**.
2. Go to **Account & Settings → API Keys** (under *Website and app settings*) → **Generate Key**.
3. **Download or copy the Key Secret now.** Razorpay shows it only once. Afterwards only the Key ID is visible. If you lose the secret, regenerate the key. That replaces the old pair, so update ChatNexGen too.
4. You now have:
   - **Key ID**, for example `rzp_test_…`. This is public, because Checkout needs it in the browser.
   - **Key Secret**. Server only. Never put it in client code, chat, tickets or git.

Repeat this in **Live mode** after KYC to get the `rzp_live_…` pair.

## Step 3: Put the keys into ChatNexGen

There are two places. **Super Admin is recommended**, and it takes priority when it is switched on.

### Option A: Super Admin → Integrations (recommended)

1. Make sure the server has `ENCRYPTION_KEY` set (64 hex characters). Secrets are stored encrypted with it (AES-256-GCM). If you ever change `ENCRYPTION_KEY`, re-enter the Razorpay secrets.
2. Sign in as super admin → **Integrations → Razorpay**.
3. Paste the **Key ID** and **Key Secret** → **Test connection**. This makes one read-only call to Razorpay, and it should say "Keys work (test mode…)".
4. Click **Generate** next to *Webhook secret* (or type your own, at least 12 characters) and **copy it**. You need it in Step 4.
5. Switch it **on** → **Save**. The card shows the **Webhook URL** and the events to subscribe.

### Option B: environment variables (fallback)

Set these in `.env.local` locally, or in the host's environment in production. Do **not** commit real values.

```bash
RAZORPAY_KEY_ID=          # rzp_test_… or rzp_live_…
RAZORPAY_KEY_SECRET=      # the Key Secret from Step 2
RAZORPAY_WEBHOOK_SECRET=  # the secret you type into the webhook in Step 4
```

Also required so the Super Admin card shows the right webhook URL:

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain   # no trailing slash
```

Restart the server after changing env vars. If keys are set in neither place, checkout is refused with "Online payments are not set up yet…".

## Step 4: Create the webhook

The webhook confirms payments server to server, so the account is activated even if the customer closes the tab after paying.

1. In the dashboard, with the **same mode** as your keys, go to **Account & Settings → Webhooks** (under *Website and app settings*) → **+ Add New Webhook**.
2. Fill in:
   - **Webhook URL**: `https://<your-domain>/api/billing/razorpay/webhook`. Copy it from the Super Admin card. It must be public HTTPS: Razorpay rejects `localhost`.
   - **Secret**: the webhook secret from Step 3. This is **not** the API Key Secret.
   - **Alert email**: your ops address. Razorpay emails it if deliveries keep failing.
   - **Active events**: tick exactly these three:
     - `payment.captured`
     - `order.paid`
     - `payment.failed`
3. **Create Webhook**. In test mode, Razorpay may ask for an OTP when you create or edit a webhook. Its docs give `754081` as the test-mode default.
4. Razorpay expects a `2xx` within 5 seconds and retries for 24 hours, then disables the webhook. The handler answers fast, because emails and WhatsApp welcome messages are sent without waiting.

After the first delivery, Super Admin → Integrations → Razorpay shows **Last webhook** with the event name and time.

## Step 5: Test in test mode

Use test keys (`rzp_test_…`) only. Test cards fail in live mode.

### Testing locally

- Checkout and the `/verify` callback work on `localhost` without a webhook.
- Razorpay cannot call `localhost`, so to test the webhook, expose your dev server with a tunnel (for example `cloudflared tunnel --url http://localhost:3002` or ngrok). Then put the tunnel's HTTPS URL + `/api/billing/razorpay/webhook` in a **test-mode** webhook. You can also test the webhook on a staging deploy.

### Test payment details

On the Razorpay test bank page, click **Success** or **Failure**.

| Method | Value | Result |
|---|---|---|
| Card (Visa debit) | `4100 2800 0000 1007`, any future expiry, any CVV | success |
| Card (Mastercard) | `5555 5100 0008 1006`, any future expiry, any CVV | success |
| Card (RuPay) | `6527 6589 0000 1005` | success |
| Card OTP | 4–10 random digits → success, fewer than 4 → fail | |
| Card (declined) | `4100 2800 0006 0003` | `card_declined` |
| Card (insufficient funds) | `4100 2800 0008 0001` | `insufficient_fund` |
| UPI ID | `success@razorpay` | success |
| UPI ID | `failure@razorpay` | failure |
| Netbanking | any bank → **Success** / **Failure** on the mock page | as chosen |

For the full and current list, see <https://razorpay.com/docs/payments/payments/test-card-details/>.

### Test checklist

1. **Signup, paid**: sign up → verify email → choose Starter → pay with a success card. Expect a "workspace is active" message and email, the user `isVerified = true`, `subscriptionExpiresAt` about a month ahead, and a `paid` row in Super Admin → Payments with *Confirmed via* `checkout`.
2. **Webhook**: in the Razorpay dashboard → Webhooks → your webhook, the delivery for `payment.captured` / `order.paid` shows `200`. Super Admin shows **Last webhook**.
3. **Closed tab**: start a payment, complete it on the bank page, and close the tab before it returns. Within seconds the webhook marks it paid (*Confirmed via* `webhook`) and activates the account.
4. **Failure**: pay with `4100 2800 0006 0003` or `failure@razorpay`. Checkout shows "Payment failed…". The row becomes `failed`, and paying again on the same order still works.
5. **Duplicate delivery**: in the Razorpay webhook log, **resend** a delivered event. The response is `{"ok":true,"duplicate":true}` and the subscription is not extended twice.
6. **Renewal**: as an active tenant, renew from **/subscription**. The end date moves forward by one month from the current end date.
7. **Expired account**: set a test user's `subscriptionExpiresAt` in the past, then log in → *Renew* dialog → pay → logged in.
8. **Promo**: create a promo in Super Admin → Offers. Apply it at signup and check the discounted amount in Checkout. A 100% code activates without opening Razorpay.

## Step 6: Go live

1. Finish KYC (Step 1) and wait for live activation.
2. In **Live mode**: generate live keys (Step 2) and create a **live** webhook with the same URL and events and a **new** secret (Step 4).
3. In Super Admin → Integrations → Razorpay, replace the Key ID/Secret with the live pair, set the new webhook secret, **Test connection** (it should say *live mode: real payments*), and **Save**.
4. Make one real ₹ payment with your own card on the Starter plan. Check that it shows in the Razorpay dashboard and in Super Admin → Payments. Refund it from the Razorpay dashboard if you like.
5. Remove the test keys from the production env if you had set them there.

---

## Invoices and transaction records

**Super Admin → Payments** (sidebar) lists every Razorpay checkout from every tenant: **Success**, **Failed** and **In process**. Each row has an invoice number (`CNX-YYYYMMDD-XXXXXXXX`) and two buttons: **View** opens the PDF and **⬇** downloads it.

Each tenant sees the same list for **their own account only** under **/subscription → Payments & invoices**, with the same View / Download buttons. The API answers 404 for anyone else's payment.

- **Success → "Invoice"** marked PAID, issued by **SAP DigiTech Solutions**: who was billed, the plan, any promo discount, the total paid, the method and the Razorpay payment and order IDs.
- **Failed / in process → "Transaction Record"**, with an UNPAID watermark and the status or failure reason, so it can't be mistaken for proof of payment.
- The company address, email and phone come from **Super Admin → Settings / CMS** (`contact_info`). The issuer is always SAP DigiTech Solutions.
- **Export transactions** (Excel, PDF, Word, TXT) exports everything that matches the current status, search and date filters.

After a successful payment the tenant lands on **/dashboard**: signup signs them in automatically, renewing from the login page signs them in, and renewing from /subscription redirects them.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| "Online payments are not set up yet" | No keys in Super Admin (or the toggle is off) and none in env. |
| "Could not load the payment window" | An ad blocker or network is blocking `checkout.razorpay.com`. |
| "We could not verify this payment…" | Signature mismatch, for example keys changed between creating the order and paying. If the webhook is set up, it still confirms the payment within a few minutes. |
| Webhook deliveries return `400 Invalid signature` | The webhook secret in Razorpay ≠ the one in Super Admin/env, or a proxy altered the body. |
| Webhook deliveries return `503 Webhook not configured` | No webhook secret saved anywhere. |
| Super Admin shows "secret could not be decrypted" | `ENCRYPTION_KEY` changed. Re-enter the Key Secret and webhook secret. |
| Test card says "card issuer is invalid" | You are using test cards with live keys. |

## Known limits (not built)

- **Refunds** are done in the Razorpay dashboard. ChatNexGen does not listen for `refund.*` events, so a refunded payment stays `paid` and the subscription is not shortened. Adjust it manually in Super Admin.
- **Auto-debit / Razorpay Subscriptions** (recurring mandates) are not used. Each month is a one-off payment the tenant makes.
- **Clinic patient payments** (appointments) are not part of this integration.
