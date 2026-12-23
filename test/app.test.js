const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");

process.env.SMTP_HOST = "";
process.env.SMTP_USER = "";
process.env.SMTP_PASS = "";
process.env.SMTP_PASSWORD = "";
process.env.CONTACT_RECEIVER = "";
process.env.CONTACT_TO = "";
process.env.CORS_ORIGIN = "https://portfolio.example.test";

const app = require("../app");
const {
  missingSmtpSettings,
  verifySmtpConnection,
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

test("allows only the configured cross-origin frontend", async () => {
  const allowed = await fetch(baseUrl, {
    headers: { Origin: "https://portfolio.example.test" },
  });
  assert.equal(
    allowed.headers.get("access-control-allow-origin"),
    "https://portfolio.example.test"
  );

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

test("reports missing SMTP settings without exposing credentials", async () => {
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
  assert.ok(missingSmtpSettings.includes("SMTP_PASS"));
  assert.ok(!JSON.stringify(result).includes("SMTP_PASS"));
});

test("skips SMTP verification and explains missing credentials", async () => {
  await assert.rejects(verifySmtpConnection(), (error) => {
    assert.equal(error.code, "SMTP_NOT_CONFIGURED");
    assert.match(error.message, /SMTP_PASS/);
    return true;
  });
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
