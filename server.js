require("dotenv").config();

const {
  isEmailConfigured,
  missingSmtpSettings,
  verifySmtpConnection,
} = require("./config/emailConfig");
const app = require("./app");

const port = Number.parseInt(process.env.PORT || "3000", 10);
const host = process.env.HOST || "0.0.0.0";

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}

const server = app.listen(port, host, () => {
  console.log(`Portfolio server listening on http://${host}:${port}`);

  if (!isEmailConfigured) {
    console.error(
      `SMTP configuration incomplete. Missing settings: ${missingSmtpSettings.join(", ")}`
    );
    return;
  }

  verifySmtpConnection()
    .then(() => console.log("SMTP connection verified."))
    .catch((error) => {
      console.error(
        "SMTP connection verification failed. Error code:",
        error.code || error.responseCode || "unknown"
      );
    });
});

server.on("error", (error) => {
  console.error("Could not start the portfolio server:", error.message);
  process.exitCode = 1;
});
