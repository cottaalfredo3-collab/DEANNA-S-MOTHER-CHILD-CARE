"use strict";

const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");

/**
 * Creates and initializes a whatsapp-web.js client, reusing a saved
 * session in ./wwebjs_auth if present. On first run, prints a QR code
 * to the terminal — scan it once from WhatsApp on your phone
 * (Settings > Linked Devices > Link a Device).
 */
function initClient() {
  const client = new Client({
    authStrategy: new LocalAuth({ dataPath: "./wwebjs_auth" }),
    puppeteer: {
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    },
  });

  client.on("qr", (qr) => {
    console.log("\nScan this QR code with WhatsApp (Linked Devices > Link a Device):\n");
    qrcode.generate(qr, { small: true });
  });

  client.on("authenticated", () => {
    console.log("WhatsApp: authenticated.");
  });

  client.on("auth_failure", (msg) => {
    console.error("WhatsApp: authentication failed:", msg);
  });

  const readyPromise = new Promise((resolve, reject) => {
    client.on("ready", () => {
      console.log("WhatsApp: client ready.");
      resolve(client);
    });
    client.on("auth_failure", (msg) => reject(new Error(`WhatsApp auth failure: ${msg}`)));
  });

  client.initialize();
  return readyPromise;
}

function toChatId(whatsappDigits) {
  return `${whatsappDigits}@c.us`;
}

function buildMessage({ recipient, issue, pdfLink }) {
  const greeting = recipient.name ? `Dear ${recipient.name},` : "Dear Catenian,";
  return `${greeting}

The latest issue of *CatIndia* — "${issue}" — is now available.

Read/download it here: ${pdfLink}

- Catenian Association India

_To stop receiving these WhatsApp updates, reply "unsubscribe"._`;
}

async function sendWhatsapp(client, { recipient, issue, pdfLink }) {
  const chatId = toChatId(recipient.whatsapp);
  const numberIdResult = await client.getNumberId(recipient.whatsapp);
  if (!numberIdResult) {
    throw new Error(`"${recipient.whatsappDisplay || recipient.whatsapp}" is not a valid WhatsApp number`);
  }
  const message = buildMessage({ recipient, issue, pdfLink });
  await client.sendMessage(numberIdResult._serialized || chatId, message);
}

module.exports = { initClient, sendWhatsapp, buildMessage, toChatId };
