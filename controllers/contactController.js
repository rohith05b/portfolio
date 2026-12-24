const {
  isEmailConfigured,
  missingResendSettings,
  sendContactEmail,
} = require("../config/emailConfig");

async function submitContact(request, response) {
  if (!isEmailConfigured) {
    console.error(
      `Contact email is not configured. Missing settings: ${missingResendSettings.join(", ")}`
    );
    return response.status(500).json({
      error: "Email configuration or delivery failed. Please try again later.",
    });
  }

  try {
    await sendContactEmail(request.body);
    return response.status(200).json({
      success: true,
      message: "Message sent successfully!",
    });
  } catch (error) {
    console.error(
      "Contact email delivery failed.",
      {
        provider: "Resend",
        code: error.code || error.name || "unknown",
        statusCode: error.statusCode || "unknown",
      }
    );
    return response.status(500).json({
      error: "Email configuration or delivery failed. Please try again later.",
    });
  }
}

module.exports = { submitContact };
