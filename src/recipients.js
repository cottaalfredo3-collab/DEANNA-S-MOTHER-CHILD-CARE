"use strict";

const fs = require("fs");
const path = require("path");
const ExcelJS = require("exceljs");

const REQUIRED_COLUMNS = ["Name", "Email", "WhatsApp", "Channel", "OptIn"];

// Minimal RFC4180-ish CSV parser: handles quoted fields, escaped quotes,
// commas/newlines inside quotes. Good enough for a small, human-edited file.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (c === "\r") {
      // ignore, \n handles the line break
    } else {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => String(cell).trim() !== ""));
}

async function readRowsFromXlsx(filePath) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);
  const sheet = workbook.worksheets[0];
  const rows = [];
  sheet.eachRow({ includeEmpty: false }, (row) => {
    const values = row.values.slice(1); // exceljs rows are 1-indexed with a leading empty slot
    rows.push(values.map((v) => (v === null || v === undefined ? "" : String(v).trim())));
  });
  return rows;
}

function readRowsFromCsv(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  return parseCsv(text).map((row) => row.map((cell) => String(cell).trim()));
}

function normalizeWhatsapp(raw) {
  if (!raw) return "";
  const digits = String(raw).replace(/[^\d]/g, "");
  return digits;
}

function isLikelyEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function parseChannels(raw) {
  const v = String(raw || "").trim().toLowerCase();
  if (v === "both") return ["email", "whatsapp"];
  if (v === "email") return ["email"];
  if (v === "whatsapp") return ["whatsapp"];
  return [];
}

function parseOptIn(raw) {
  const v = String(raw || "").trim().toLowerCase();
  return v === "yes" || v === "y" || v === "true" || v === "1";
}

/**
 * Load and validate the recipient list from a .csv or .xlsx file.
 * Returns { recipients, warnings } where recipients only includes
 * rows that opted in and have valid contact info for their channel(s).
 */
async function loadRecipients(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  let rows;
  if (ext === ".xlsx" || ext === ".xlsm") {
    rows = await readRowsFromXlsx(filePath);
  } else if (ext === ".csv") {
    rows = readRowsFromCsv(filePath);
  } else {
    throw new Error(`Unsupported recipient file type "${ext}". Use .csv or .xlsx.`);
  }

  if (rows.length === 0) {
    throw new Error(`Recipient file "${filePath}" is empty.`);
  }

  const header = rows[0].map((h) => String(h).trim());
  const colIndex = {};
  for (const required of REQUIRED_COLUMNS) {
    const idx = header.findIndex((h) => h.toLowerCase() === required.toLowerCase());
    if (idx === -1) {
      throw new Error(
        `Recipient file is missing the required column "${required}". ` +
          `Expected columns: ${REQUIRED_COLUMNS.join(", ")}`
      );
    }
    colIndex[required] = idx;
  }

  const recipients = [];
  const warnings = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 1; // 1-indexed with header on row 1, matches what a user sees in Excel
    const name = (row[colIndex.Name] || "").trim();
    const email = (row[colIndex.Email] || "").trim();
    const whatsappRaw = (row[colIndex.WhatsApp] || "").trim();
    const whatsapp = normalizeWhatsapp(whatsappRaw);
    const channels = parseChannels(row[colIndex.Channel]);
    const optIn = parseOptIn(row[colIndex.OptIn]);

    if (!name) {
      warnings.push(`Row ${rowNum}: skipped, missing Name.`);
      continue;
    }
    if (!optIn) {
      continue; // silently skip — not opted in, not an error
    }
    if (channels.length === 0) {
      warnings.push(`Row ${rowNum} (${name}): skipped, Channel must be "Email", "WhatsApp", or "Both".`);
      continue;
    }

    const usableChannels = [];
    for (const ch of channels) {
      if (ch === "email") {
        if (isLikelyEmail(email)) {
          usableChannels.push("email");
        } else {
          warnings.push(`Row ${rowNum} (${name}): wants Email but address "${email}" looks invalid — skipping email for this person.`);
        }
      }
      if (ch === "whatsapp") {
        if (whatsapp.length >= 10) {
          usableChannels.push("whatsapp");
        } else {
          warnings.push(`Row ${rowNum} (${name}): wants WhatsApp but number "${whatsappRaw}" looks invalid (need country code) — skipping WhatsApp for this person.`);
        }
      }
    }

    if (usableChannels.length === 0) {
      continue;
    }

    recipients.push({
      rowNum,
      name,
      email,
      whatsapp,
      whatsappDisplay: whatsappRaw,
      channels: usableChannels,
    });
  }

  return { recipients, warnings };
}

module.exports = { loadRecipients, REQUIRED_COLUMNS };
