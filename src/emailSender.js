"use strict";

const nodemailer = require("nodemailer");

function createTransport() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    throw new Error(
      "GMAIL_USER and GMAIL_APP_PASSWORD must be set in .env — see .env.example."
    );
  }
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
}

function buildEmail({ recipient, issue, pdfLink, fromName, fromAddress, replyTo }) {
  const subject = `${issue} — Your CatIndia magazine is here`;
  const greeting = recipient.name ? `Dear ${recipient.name},` : "Dear Catenian,";
  const text = `${greeting}

The latest issue of CatIndia — "${issue}" — is now available.

Read/download it here: ${pdfLink}

Warm regards,
Catenian Association India

---
You're receiving this because you're on the CatIndia distribution list.
To stop receiving these emails, reply to this message with "unsubscribe".`;

  const html = `<p>${greeting}</p>
<p>The latest issue of CatIndia — <strong>${escapeHtml(issue)}</strong> — is now available.</p>
<p><a href="${escapeAttr(pdfLink)}">Click here to read/download the issue</a></p>
<p>Warm regards,<br>Catenian Association India</p>
<hr>
<p style="font-size:12px;color:#666;">
You're receiving this because you're on the CatIndia distribution list.
To stop receiving these emails, reply to this message with "unsubscribe".
</p>`;

  return {
    from: `"${fromName}" <${fromAddress}>`,
    to: recipient.email,
    replyTo: replyTo || fromAddress,
    subject,
    text,
    html,
  };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

function escapeAttr(s) {
  return String(s).replace(/"/g, "&quot;");
}

async function sendEmail(transport, { recipient, issue, pdfLink }) {
  const fromAddress = process.env.GMAIL_USER;
  const fromName = process.env.EMAIL_FROM_NAME || "Catenian Association India";
  const replyTo = process.env.EMAIL_REPLY_TO;
  const message = buildEmail({ recipient, issue, pdfLink, fromName, fromAddress, replyTo });
  await transport.sendMail(message);
}

module.exports = { createTransport, sendEmail, buildEmail };
