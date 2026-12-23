const express = require("express");
const { rateLimit } = require("express-rate-limit");
const contactValidation = require("../middleware/validation");
const { submitContact } = require("../controllers/contactController");

const router = express.Router();
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many messages. Please try again in a little while." },
});

router.post("/", contactLimiter, contactValidation, submitContact);

module.exports = router;
