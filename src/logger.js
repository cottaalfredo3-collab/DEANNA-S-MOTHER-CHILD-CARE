"use strict";

const fs = require("fs");
const path = require("path");

const LOG_DIR = path.join(__dirname, "..", "logs");
const LOG_FILE = path.join(LOG_DIR, "sendlog.csv");
const HEADER = "timestamp,issue,channel,name,target,status,error";

function csvEscape(value) {
  const s = String(value === undefined || value === null ? "" : value);
  if (/[",\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function ensureLogFile() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
  if (!fs.existsSync(LOG_FILE)) {
    fs.writeFileSync(LOG_FILE, HEADER + "\n", "utf8");
  }
}

// key = issue|channel|target, used to skip people already successfully reached.
function keyFor(issue, channel, target) {
  return `${issue}|${channel}|${String(target).toLowerCase()}`;
}

/**
 * Load the set of (issue, channel, target) combinations that have already
 * been sent successfully, so a re-run only retries failures/new people.
 */
function loadAlreadySent() {
  ensureLogFile();
  const text = fs.readFileSync(LOG_FILE, "utf8");
  const lines = text.split("\n").filter((l) => l.trim() !== "");
  const sent = new Set();
  // skip header (line 0)
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 6) continue;
    const [, issue, channel, , target, status] = cols;
    if (status === "sent") {
      sent.add(keyFor(issue, channel, target));
    }
  }
  return sent;
}

// Simple parser matching csvEscape's quoting rules, sufficient for our own log file.
function parseCsvLine(line) {
  const cols = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"') {
        if (line[i + 1] === '"') {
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
      cols.push(field);
      field = "";
    } else {
      field += c;
    }
  }
  cols.push(field);
  return cols;
}

/**
 * Append one send result to the log.
 * status: "sent" | "failed" | "skipped"
 */
function logResult({ issue, channel, name, target, status, error }) {
  ensureLogFile();
  const row = [
    new Date().toISOString(),
    issue,
    channel,
    name,
    target,
    status,
    error || "",
  ]
    .map(csvEscape)
    .join(",");
  fs.appendFileSync(LOG_FILE, row + "\n", "utf8");
}

module.exports = { loadAlreadySent, logResult, keyFor, LOG_FILE };
