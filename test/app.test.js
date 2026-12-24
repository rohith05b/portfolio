const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");

process.env.RESEND_API_KEY = "";
process.env.CONTACT_RECEIVER = "";
process.env.CONTACT_TO = "";
process.env.CORS_ORIGIN = "https://portfolio.rohith05b.com";

const app = require("../app");
const {
  missingResendSettings,
  sendContactEmail,
} = require("../config/emailConfig");

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("serves the portfolio without exposing environment files", async () => {
  const page = await fetch(baseUrl);
  assert.equal(page.status, 200);
  assert.match(page.headers.get("content-security-policy"), /default-src 'self'/);
  assert.match(await page.text(), /Rohith B/);

  const envFile = await fetch(`${baseUrl}/.env`);
  assert.equal(envFile.status, 404);
});

test("serves the portfolio project preview image", async () => {
  const image = await fetch(`${baseUrl}/images/portfolio-preview.png`);
  assert.equal(image.status, 200);
  assert.match(image.headers.get("content-type"), /image\/png/);
});

test("allows only the configured cross-origin frontend", async () => {
  const allowed = await fetch(baseUrl, {
    headers: { Origin: "https://portfolio.rohith05b.com" },
  });
  assert.equal(
    allowed.headers.get("access-control-allow-origin"),
    "https://portfolio.rohith05b.com"
  );

  const preflight = await fetch(`${baseUrl}/api/contact`, {
    method: "OPTIONS",
    headers: {
      Origin: "https://portfolio.rohith05b.com",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(
    preflight.headers.get("access-control-allow-origin"),
    "https://portfolio.rohith05b.com"
  );
  assert.match(preflight.headers.get("access-control-allow-methods"), /POST/);

  const untrusted = await fetch(baseUrl, {
    headers: { Origin: "https://untrusted.example.test" },
  });
  assert.equal(untrusted.headers.get("access-control-allow-origin"), null);
});

test("rejects invalid contact data", async () => {
  const response = await fetch(`${baseUrl}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Visitor",
      email: "not-an-email",
      subject: "Hello",
      message: "A message",
      website: "",
    }),
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /check your name/i);
});

test("rejects honeypot submissions", async () => {
  const response = await fetch(`${baseUrl}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Bot",
      email: "bot@example.com",
      subject: "Spam",
      message: "Spam message",
      website: "filled by a bot",
    }),
  });
  assert.equal(response.status, 400);
});

test("reports missing Resend settings without exposing credentials", async () => {
  const response = await fetch(`${baseUrl}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Visitor",
      email: "visitor@example.com",
      subject: "Question",
      message: "Hello",
      website: "",
    }),
  });
  assert.equal(response.status, 500);
  const result = await response.json();
  assert.equal(result.success, undefined);
  assert.equal(
    result.error,
    "Email configuration or delivery failed. Please try again later."
  );
  assert.ok(missingResendSettings.includes("RESEND_API_KEY"));
  assert.ok(!JSON.stringify(result).includes("RESEND_API_KEY"));
});

test("rejects email delivery when Resend is not configured", async () => {
  await assert.rejects(
    sendContactEmail({
      name: "Visitor",
      email: "visitor@example.com",
      subject: "Question",
      message: "Hello",
    }),
    (error) => {
      assert.equal(error.code, "RESEND_NOT_CONFIGURED");
      assert.match(error.message, /RESEND_API_KEY/);
      return true;
    }
  );
});

test("rate limits repeated contact requests", async () => {
  const statuses = [];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Visitor",
        email: "visitor@example.com",
        subject: "Question",
        message: "Hello",
        website: "",
      }),
    });
    statuses.push(response.status);
  }
  assert.ok(statuses.includes(429), statuses.join(", "));
});
