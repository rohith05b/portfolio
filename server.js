require("dotenv").config();

const {
  isEmailConfigured,
  missingResendSettings,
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
      `Resend configuration incomplete. Missing settings: ${missingResendSettings.join(", ")}`
    );
  }
});

server.on("error", (error) => {
  console.error("Could not start the portfolio server:", error.message);
  process.exitCode = 1;
});
