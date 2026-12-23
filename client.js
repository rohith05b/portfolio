const contactForm = document.querySelector("#contact-form");
const navCollapse = document.querySelector("#navbarNav");

if (navCollapse && window.bootstrap) {
  navCollapse.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      if (navCollapse.classList.contains("show")) {
        window.bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
      }
    });
  });
}

if (contactForm) {
  const submitButton = contactForm.querySelector('button[type="submit"]');
  const statusMessage = document.querySelector("#contact-status");
  const failureMessage =
    "Email configuration or delivery failed. Please try again later.";
  let isSubmitting = false;

  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isSubmitting || !contactForm.reportValidity()) {
      return;
    }

    isSubmitting = true;
    statusMessage.textContent = "";
    statusMessage.className = "contact-status";
    submitButton.disabled = true;
    submitButton.setAttribute("aria-busy", "true");
    submitButton.textContent = "Sending message...";

    const formData = new FormData(contactForm);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("https://rohith-b-portfolio-api.onrender.com/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const responseBody = await response.text();
      let result;

      try {
        result = JSON.parse(responseBody);
      } catch {
        throw new Error(failureMessage);
      }

      if (!response.ok) {
        throw new Error(failureMessage);
      }
      if (!result || result.success !== true || typeof result.message !== "string") {
        throw new Error(failureMessage);
      }

      statusMessage.textContent = result.message;
      statusMessage.classList.add("is-success");
      contactForm.reset();
    } catch {
      statusMessage.textContent = failureMessage;
      statusMessage.classList.add("is-error");
    } finally {
      isSubmitting = false;
      submitButton.disabled = false;
      submitButton.removeAttribute("aria-busy");
      submitButton.textContent = "Send Message";
    }
  });
}
