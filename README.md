# Rohith B — Portfolio

Responsive portfolio website with a Node.js/Express contact API and Resend
email delivery.

## Requirements

- Node.js 22 or newer
- A Resend API key
- A recipient email address in `CONTACT_RECEIVER`

## Run locally

```powershell
npm ci
```

If you do not already have a `.env`, create one from the example. If it exists,
edit it without replacing existing credentials:

```powershell
if (-not (Test-Path .env)) {
  Copy-Item .env.example .env
}
notepad .env
```

Set `RESEND_API_KEY` to your Resend API key and `CONTACT_RECEIVER` to the inbox
that should receive portfolio messages. Keep the key in this server-side `.env`
file; never put it in `client.js`, other frontend files, or a public repository.
Then start the server:

```powershell
npm start
```

Open [http://localhost:3000](http://localhost:3000). For automatic restarts
during development, use `npm run dev`. The Express server serves the portfolio
and `/api/contact` from one origin; do not use a static-only preview server.

## Resend sender setup

The backend sends with `Rohith B Portfolio <onboarding@resend.dev>` by default,
which is Resend's valid onboarding sender. Resend limits that sender to
recipients verified in your Resend account. For general delivery, verify a
domain in Resend and set the optional `RESEND_FROM` environment variable to an
address on that domain, for example
`Rohith B Portfolio <contact@yourdomain.com>`.

The visitor's email is set as `Reply-To`; email content is sent as both
plain-text and escaped HTML. The API only reports success after Resend accepts
the send request.

## Contact API

`POST /api/contact` accepts JSON with `name`, `email`, `subject`, `message`,
and the empty honeypot field `website`. It validates field types and lengths,
limits requests to five per IP per 15 minutes, and returns JSON errors for
invalid submissions (HTTP 400), rate limits (HTTP 429), or Resend
configuration/delivery failures (HTTP 500). It returns HTTP 200 only after
Resend accepts the message. The frontend calls the existing endpoint and does
not contain or need the Resend API key. If you host it separately, set
`CORS_ORIGIN` to that exact trusted frontend origin; do not use a wildcard.

## Tests

```powershell
npm test
npm audit
```

The tests cover static-file protection, CSP headers, CORS allowlisting, input
validation, honeypot rejection, missing Resend configuration, and rate
limiting. They do not claim to verify email delivery; submit a real test
message after configuring Resend.

## Deploy to Render

The root `render.yaml` configures a Node web service and prompts for
`RESEND_API_KEY` as a private secret. The selected always-on Render plan may be
paid; check current pricing before applying it.

1. Create a Resend account and an API key. For production delivery, verify a
   sending domain in Resend and configure the required DNS records.
2. Push the repository to GitHub. Do not commit `.env`.
3. In Render, create a **Blueprint** and connect the repository.
4. Enter the API key when prompted for `RESEND_API_KEY`. Confirm
   `CONTACT_RECEIVER` is the inbox where you want messages delivered.
5. If you verified a sending domain, add `RESEND_FROM` in the Render service
   environment using an address on that verified domain. Without it, the
   onboarding sender works only for verified recipients.
6. Apply the Blueprint, open the public `onrender.com` URL, and submit a real
   test message.

Never put `RESEND_API_KEY` in frontend code or expose it in browser requests.
Render injects it into the Node.js server environment at runtime. Render
terminates HTTPS for the public site. Add a custom domain in Render if desired.
