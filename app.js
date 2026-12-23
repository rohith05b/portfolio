require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const path = require("node:path");
const contactRoutes = require("./routes/contactRoutes");

const app = express();
const projectRoot = __dirname;
const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, Boolean(origin && allowedOrigins.includes(origin)));
    },
  })
);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", "https://cdnjs.cloudflare.com", "data:"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        imgSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://cdn.jsdelivr.net",
          "https://cdnjs.cloudflare.com",
        ],
      },
    },
  })
);

app.use(express.json({ limit: "16kb" }));

app.get("/", (request, response) => {
  response.sendFile(path.join(projectRoot, "index.html"));
});

app.get("/style.css", (request, response) => {
  response.sendFile(path.join(projectRoot, "style.css"));
});

app.get("/client.js", (request, response) => {
  response.sendFile(path.join(projectRoot, "client.js"));
});

app.use(
  "/images",
  express.static(path.join(projectRoot, "images"), {
    fallthrough: false,
    index: false,
    maxAge: process.env.NODE_ENV === "production" ? "1d" : 0,
  })
);

app.use("/api/contact", contactRoutes);

app.use((request, response) => {
  response.status(404).json({ error: "Not found." });
});

app.use((error, request, response, next) => {
  if (response.headersSent) {
    return next(error);
  }

  if (error.type === "entity.parse.failed") {
    return response.status(400).json({ error: "Invalid JSON request." });
  }
  if (error.type === "entity.too.large") {
    return response.status(413).json({ error: "The request is too large." });
  }
  if (error.status === 404) {
    return response.status(404).json({ error: "Not found." });
  }

  console.error("Request failed:", error.message);
  return response.status(500).json({ error: "An unexpected server error occurred." });
});

module.exports = app;
