# Easy Volt Pay Pro

Full-stack VTU & Utility Payments app built with **Nexus AI Builder**.

## Features & Endpoints
- `index.html` — Frontend UI with Sign Up, Login, Forgot Password (Resend API), Airtime, Data, Cable TV, Electricity, Deposit Bank Transfer with Screenshot & Sender details, and Admin API & Deposit Confirmation console.
- `api/balance.js` — `GET /api/balance` (Wallet balance check)
- `api/airtime.js` — `POST /api/airtime` (Airtime topup)
- `api/data.js` — `POST /api/data` (Data bundle purchase)
- `api/cable.js` — `POST /api/cable` (DSTV, GOtv, Startimes)
- `api/electricity.js` — `POST /api/electricity` (Disco token generation)
- `api/forgot-password.js` — `POST /api/forgot-password` (Resend API integration for password reset links)
- `api/webhook.js` — `POST /api/webhook` (HMAC-secured transaction webhooks)
- `vercel.json` — Vercel routing configuration

## Environment Variables (Vercel)
- `VTU_API_KEY` — Your VTU provider API key
- `VTU_BASE_URL` — Your VTU provider HTTPS base URL
- `WEBHOOK_SECRET` — Secret for verifying provider webhooks
- `RESEND_API_KEY` — Resend API key for sending forgot password emails