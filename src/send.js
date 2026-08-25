#!/usr/bin/env node
"use strict";

require("dotenv").config();
const fs = require("fs");
const path = require("path");

const { loadRecipients } = require("./recipients");
const { loadAlreadySent, logResult, keyFor } = require("./logger");
const { createTransport, sendEmail } = require("./emailSender");
const { initClient, sendWhatsapp } = require("./whatsappSender");

function printHelp() {
  console.log(`
CatIndia distribution tool

Usage:
  node src/send.js --issue "CatIndia - August 2026" --pdf-link "https://..." [options]

Required:
  --issue "<name>"     Issue name/date, used in the email subject and message body.
  --pdf-link "<url>"   Link to the hosted PDF (Google Drive/Dropbox/website share link).

Options:
  --file <path>        Recipient list file (.csv or .xlsx). Default: data/recipients.xlsx,
                        falling back to data/recipients.csv.
  --only <channel>     Restrict sending to "email" or "whatsapp" only. Default: both.
  --dry-run            Show what would be sent, to whom, without sending anything.
  --test                Send only to the TEST_EMAIL / TEST_WHATSAPP contacts from .env,
                        ignoring the recipient list. Use this before a real send.
  --help                Show this help.

Examples:
  node src/send.js --issue "CatIndia - Aug 2026" --pdf-link "https://..." --dry-run
  node src/send.js --issue "CatIndia - Aug 2026" --pdf-link "https://..." --test
  node src/send.js --issue "CatIndia - Aug 2026" --pdf-link "https://..."
`);
}

function parseArgs(argv) {
  const args = { only: "both" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case "--issue":
        args.issue = argv[++i];
        break;
      case "--pdf-link":
        args.pdfLink = argv[++i];
        break;
      case "--file":
        args.file = argv[++i];
        break;
      case "--only":
        args.only = argv[++i];
        break;
      case "--dry-run":
        args.dryRun = true;
        break;
      case "--test":
        args.test = true;
        break;
      case "--help":
      case "-h":
        args.help = true;
        break;
      default:
        console.warn(`Unknown argument: ${a}`);
    }
  }
  return args;
}

function resolveRecipientsFile(explicitPath) {
  if (explicitPath) {
    if (!fs.existsSync(explicitPath)) {
      throw new Error(`Recipient file not found: ${explicitPath}`);
    }
    return explicitPath;
  }
  const candidates = [
    path.join("data", "recipients.xlsx"),
    path.join("data", "recipients.csv"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error(
    `No recipient file found. Put your list at data/recipients.xlsx or data/recipients.csv, ` +
      `or pass --file <path>. See data/recipients.sample.csv for the expected format.`
  );
}

function buildTestRecipients(only) {
  const testEmail = process.env.TEST_EMAIL;
  const testWhatsapp = process.env.TEST_WHATSAPP;
  const channels = [];
  if ((only === "both" || only === "email") && testEmail) channels.push("email");
  if ((only === "both" || only === "whatsapp") && testWhatsapp) channels.push("whatsapp");
  if (channels.length === 0) {
    throw new Error(
      "No TEST_EMAIL/TEST_WHATSAPP configured in .env (or none apply to --only), so --test has nothing to send to."
    );
  }
  return [
    {
      rowNum: 0,
      name: "Test Recipient",
      email: testEmail || "",
      whatsapp: (testWhatsapp || "").replace(/[^\d]/g, ""),
      whatsappDisplay: testWhatsapp || "",
      channels,
    },
  ];
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function filterByOnly(recipients, only) {
  if (only === "both") return recipients;
  return recipients
    .map((r) => ({ ...r, channels: r.channels.filter((c) => c === only) }))
    .filter((r) => r.channels.length > 0);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printHelp();
    return;
  }

  if (!args.issue || !args.pdfLink) {
    console.error("Error: --issue and --pdf-link are required.\n");
    printHelp();
    process.exitCode = 1;
    return;
  }

  if (!["both", "email", "whatsapp"].includes(args.only)) {
    console.error(`Error: --only must be "email", "whatsapp", or "both".`);
    process.exitCode = 1;
    return;
  }

  let recipients;
  let warnings = [];

  if (args.test) {
    recipients = buildTestRecipients(args.only);
    console.log(`Test mode: sending only to configured test contact(s).`);
  } else {
    const file = resolveRecipientsFile(args.file);
    console.log(`Loading recipients from ${file} ...`);
    const loaded = await loadRecipients(file);
    recipients = filterByOnly(loaded.recipients, args.only);
    warnings = loaded.warnings;
  }

  if (warnings.length > 0) {
    console.log(`\n${warnings.length} warning(s) while loading recipients:`);
    for (const w of warnings) console.log(`  - ${w}`);
  }

  const emailTargets = recipients.filter((r) => r.channels.includes("email"));
  const whatsappTargets = recipients.filter((r) => r.channels.includes("whatsapp"));

  console.log(
    `\nIssue: ${args.issue}\nPDF link: ${args.pdfLink}\nEmail recipients: ${emailTargets.length}\nWhatsApp recipients: ${whatsappTargets.length}`
  );

  if (args.dryRun) {
    console.log("\n--- DRY RUN: nothing will actually be sent ---\n");
    console.log("EMAIL would go to:");
    for (const r of emailTargets) console.log(`  - ${r.name} <${r.email}>`);
    console.log("\nWHATSAPP would go to:");
    for (const r of whatsappTargets) console.log(`  - ${r.name} <+${r.whatsapp}>`);
    console.log("\n--- End of dry run ---");
    return;
  }

  const alreadySent = loadAlreadySent();
  const batchSize = parseInt(process.env.BATCH_SIZE || "20", 10);
  const delayBetweenSends = parseInt(process.env.DELAY_BETWEEN_SENDS_MS || "4000", 10);
  const delayBetweenBatches = parseInt(process.env.DELAY_BETWEEN_BATCHES_MS || "30000", 10);

  const summary = {
    email: { sent: 0, failed: 0, skipped: 0 },
    whatsapp: { sent: 0, failed: 0, skipped: 0 },
  };

  // ---- EMAIL ----
  if (emailTargets.length > 0) {
    console.log(`\nSending email...`);
    const transport = createTransport();
    let count = 0;
    for (const recipient of emailTargets) {
      const key = keyFor(args.issue, "email", recipient.email);
      if (alreadySent.has(key)) {
        summary.email.skipped++;
        continue;
      }
      try {
        await sendEmail(transport, { recipient, issue: args.issue, pdfLink: args.pdfLink });
        logResult({ issue: args.issue, channel: "email", name: recipient.name, target: recipient.email, status: "sent" });
        summary.email.sent++;
        console.log(`  [email] sent -> ${recipient.name} <${recipient.email}>`);
      } catch (err) {
        logResult({ issue: args.issue, channel: "email", name: recipient.name, target: recipient.email, status: "failed", error: err.message });
        summary.email.failed++;
        console.log(`  [email] FAILED -> ${recipient.name} <${recipient.email}>: ${err.message}`);
      }
      count++;
      if (count % batchSize === 0) {
        console.log(`  ...pausing ${delayBetweenBatches}ms after ${count} emails...`);
        await sleep(delayBetweenBatches);
      } else {
        await sleep(delayBetweenSends);
      }
    }
  }

  // ---- WHATSAPP ----
  if (whatsappTargets.length > 0) {
    console.log(`\nStarting WhatsApp client (scan the QR code below on first run)...`);
    const client = await initClient();
    let count = 0;
    for (const recipient of whatsappTargets) {
      const key = keyFor(args.issue, "whatsapp", recipient.whatsapp);
      if (alreadySent.has(key)) {
        summary.whatsapp.skipped++;
        continue;
      }
      try {
        await sendWhatsapp(client, { recipient, issue: args.issue, pdfLink: args.pdfLink });
        logResult({ issue: args.issue, channel: "whatsapp", name: recipient.name, target: recipient.whatsapp, status: "sent" });
        summary.whatsapp.sent++;
        console.log(`  [whatsapp] sent -> ${recipient.name} <+${recipient.whatsapp}>`);
      } catch (err) {
        logResult({ issue: args.issue, channel: "whatsapp", name: recipient.name, target: recipient.whatsapp, status: "failed", error: err.message });
        summary.whatsapp.failed++;
        console.log(`  [whatsapp] FAILED -> ${recipient.name} <+${recipient.whatsapp}>: ${err.message}`);
      }
      count++;
      if (count % batchSize === 0) {
        console.log(`  ...pausing ${delayBetweenBatches}ms after ${count} WhatsApp messages...`);
        await sleep(delayBetweenBatches);
      } else {
        await sleep(delayBetweenSends);
      }
    }
    await client.destroy();
  }

  console.log(`\n=== Summary for "${args.issue}" ===`);
  console.log(`Email:    sent=${summary.email.sent} failed=${summary.email.failed} skipped(already sent)=${summary.email.skipped}`);
  console.log(`WhatsApp: sent=${summary.whatsapp.sent} failed=${summary.whatsapp.failed} skipped(already sent)=${summary.whatsapp.skipped}`);
  console.log(`\nFull log: logs/sendlog.csv`);
  if (summary.email.failed > 0 || summary.whatsapp.failed > 0) {
    console.log(`\nSome sends failed. Just re-run the same command — it will only retry the failures.`);
  }
}

main().catch((err) => {
  console.error("\nFatal error:", err.message);
  process.exitCode = 1;
});
