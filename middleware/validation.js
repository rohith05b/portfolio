const { body, validationResult } = require("express-validator");

const contactValidation = [
  body("name")
    .isString()
    .withMessage("Enter your name.")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("Enter your name.")
    .bail()
    .isLength({ max: 100 })
    .withMessage("Name must be 100 characters or fewer."),
  body("email")
    .isString()
    .withMessage("Enter a valid email address.")
    .bail()
    .trim()
    .isLength({ max: 254 })
    .withMessage("Email address is too long.")
    .bail()
    .isEmail()
    .withMessage("Enter a valid email address."),
  body("subject")
    .isString()
    .withMessage("Enter a subject.")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("Enter a subject.")
    .bail()
    .isLength({ max: 150 })
    .withMessage("Subject must be 150 characters or fewer.")
    .bail()
    .custom((value) => !/[\r\n]/.test(value))
    .withMessage("Subject cannot contain line breaks."),
  body("message")
    .isString()
    .withMessage("Enter a message.")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("Enter a message.")
    .bail()
    .isLength({ max: 5000 })
    .withMessage("Message must be 5000 characters or fewer."),
  body("website")
    .custom(
      (value) => value === undefined || (typeof value === "string" && value.trim() === "")
    )
    .withMessage("Submission could not be accepted."),
  (request, response, next) => {
    const errors = validationResult(request);
    if (!errors.isEmpty()) {
      return response.status(400).json({
        error: "Please check your name, email, subject, and message.",
        details: errors.array().map(({ path, msg }) => ({ field: path, message: msg })),
      });
    }
    return next();
  },
];

module.exports = contactValidation;
