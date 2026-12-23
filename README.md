# Rohith B — Portfolio

Responsive portfolio website with a Node.js/Express contact API and Gmail
SMTP delivery.

## Requirements

- Node.js 22 or newer
- A Gmail App Password for sending contact notifications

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

Set `SMTP_PASS` to your Gmail App Password in `.env`, then start the server.
The example has the complete required variable names and does not contain a
password:

```powershell
npm start
```

Open [http://localhost:3000](http://localhost:3000). For automatic restarts
during development, use `npm run dev`. The Express server serves the portfolio
and `/api/contact` from one origin; do not use a static-only preview server.

If you already have a `.env`, do not replace it; update its settings without
deleting existing values. The mail configuration also accepts the earlier
`SMTP_PASSWORD` and `CONTACT_TO` names as aliases for `SMTP_PASS` and
`CONTACT_RECEIVER`.

## Gmail SMTP

Set `SMTP_USER` to the verified Gmail account that sends the email and
`CONTACT_RECEIVER` to the inbox that receives messages. For Gmail, create an
[App Password](https://support.google.com/accounts/answer/185833) with
2-Step Verification enabled and use it as `SMTP_PASS`. Do not use your normal
Gmail password, commit `.env`, or share the App Password. Port 465 uses secure
SMTP (`SMTP_SECURE=true`).

The backend sends both plain-text and escaped HTML email, uses the verified
Gmail account as `From`, and sets the visitor's address as `Reply-To`. It does
not return a success response unless Nodemailer reports that the email was
accepted. SMTP delivery still needs to be configured and tested with your
App Password.

## Contact API

`POST /api/contact` accepts JSON with `name`, `email`, `subject`, `message`,
and the empty honeypot field `website`. It validates field types and lengths,
limits requests to five per IP per 15 minutes, and returns JSON errors for
invalid submissions (HTTP 400), rate limits, or SMTP configuration/delivery
failures (HTTP 500). It returns HTTP 200 only after Nodemailer confirms delivery.
The frontend uses a relative API URL and is served by Express from the same
origin. If you host it separately, set `CORS_ORIGIN` to that exact trusted
frontend origin; do not use a wildcard.

## Tests

```powershell
npm test
npm audit
```

The tests cover static-file protection, CSP headers, CORS allowlisting, input
validation, honeypot rejection, SMTP configuration handling, and rate limiting.
They do not claim to verify email delivery; submit a real test message after
setting a fresh App Password.

## Deploy to Render

The root `render.yaml` configures a Node web service, production environment,
and prompts for `SMTP_PASS` as a private secret. The selected always-on Render
plan may be paid; check current pricing before applying it.

1. Push the repository to GitHub. Do not commit `.env`.
2. In Render, create a **Blueprint** and connect the repository.
3. Enter your Gmail App Password for `SMTP_PASS` when prompted and apply the
   Blueprint.
4. Open the public `onrender.com` URL and submit a real test message.

You need your own GitHub and Render account to publish the site. Render
terminates HTTPS for the public site. Add a custom domain in Render if desired.
