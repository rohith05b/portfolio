const nodemailer = require("nodemailer");

const smtpHost = process.env.SMTP_HOST;
const smtpPortValue = process.env.SMTP_PORT;
const smtpUser = process.env.SMTP_USER;
const smtpPassword = process.env.SMTP_PASS || process.env.SMTP_PASSWORD;
const contactReceiver =
  process.env.CONTACT_RECEIVER ||
  process.env.CONTACT_TO;
const smtpPort = Number(smtpPortValue || "465");
const secureValue =
  process.env.SMTP_SECURE !== undefined
    ? process.env.SMTP_SECURE
    : process.env.SMTP_USE_SSL;
const normalizedSecureValue =
  secureValue === undefined ? undefined : secureValue.trim().toLowerCase();
const missingSmtpSettings = [];
if (secureValue === undefined) missingSmtpSettings.push("SMTP_SECURE");
const smtpSecure =
  normalizedSecureValue === undefined
    ? smtpPort === 465
    : normalizedSecureValue === "true";

if (!smtpHost) missingSmtpSettings.push("SMTP_HOST");
if (!smtpPortValue) missingSmtpSettings.push("SMTP_PORT");
if (!smtpUser) missingSmtpSettings.push("SMTP_USER");
if (!smtpPassword) missingSmtpSettings.push("SMTP_PASS");
if (!contactReceiver) missingSmtpSettings.push("CONTACT_RECEIVER");
if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
  missingSmtpSettings.push("SMTP_PORT must be a valid TCP port");
}
if (
  normalizedSecureValue !== undefined &&
  !["true", "false"].includes(normalizedSecureValue)
) {
  missingSmtpSettings.push("SMTP_SECURE must be true or false");
}

const isEmailConfigured = missingSmtpSettings.length === 0;
const transporter = isEmailConfigured
  ? nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: {
        user: smtpUser,
        pass: smtpPassword,
      },
    })
  : null;

async function verifySmtpConnection() {
  if (!transporter) {
    const error = new Error(
      `Missing SMTP configuration: ${missingSmtpSettings.join(", ")}`
    );
    error.code = "SMTP_NOT_CONFIGURED";
    throw error;
  }
  await transporter.verify();
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

async function sendContactEmail({ name, email, subject, message }) {
  if (!transporter) {
    const error = new Error("SMTP email delivery is not configured.");
    error.code = "SMTP_NOT_CONFIGURED";
    throw error;
  }

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br>");

  await transporter.sendMail({
    from: {
      name: "Rohith B Portfolio",
      address: smtpUser,
    },
    to: contactReceiver,
    replyTo: email,
    subject: `Portfolio contact: ${subject}`,
    text: [
      "A new message was sent from your portfolio.",
      "",
      `Visitor Name: ${name}`,
      `Visitor Email: ${email}`,
      `Subject: ${subject}`,
      "",
      "Message:",
      message,
    ].join("\n"),
    html: `
      <div style="font-family:Arial,sans-serif;color:#172033;line-height:1.6">
        <h2 style="color:#6d28d9">New portfolio message</h2>
        <p><strong>Visitor Name:</strong> ${safeName}</p>
        <p><strong>Visitor Email:</strong> ${safeEmail}</p>
        <p><strong>Subject:</strong> ${safeSubject}</p>
        <div>
          <strong>Message:</strong>
          <p>${safeMessage}</p>
        </div>
      </div>
    `,
  });
}

module.exports = {
  isEmailConfigured,
  missingSmtpSettings,
  sendContactEmail,
  verifySmtpConnection,
};
