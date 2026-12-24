const { Resend } = require("resend");

const resendApiKey = process.env.RESEND_API_KEY;
const contactReceiver = process.env.CONTACT_RECEIVER;
const resendFrom =
  process.env.RESEND_FROM || "Rohith B Portfolio <onboarding@resend.dev>";
const missingResendSettings = [];

if (!resendApiKey) missingResendSettings.push("RESEND_API_KEY");
if (!contactReceiver) missingResendSettings.push("CONTACT_RECEIVER");

const isEmailConfigured = missingResendSettings.length === 0;
const resend = isEmailConfigured ? new Resend(resendApiKey) : null;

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
  if (!resend) {
    const error = new Error(
      `Missing Resend configuration: ${missingResendSettings.join(", ")}`
    );
    error.code = "RESEND_NOT_CONFIGURED";
    throw error;
  }

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br>");
  const result = await resend.emails.send({
    from: resendFrom,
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

  if (result.error) {
    const error = new Error("Resend rejected the contact email.");
    error.code = result.error.name || "RESEND_API_ERROR";
    error.statusCode = result.error.statusCode;
    throw error;
  }
}

module.exports = {
  isEmailConfigured,
  missingResendSettings,
  sendContactEmail,
};
