# CatIndia Distribution Tool

Sends each new issue of *CatIndia* (the Catenian Association India magazine)
to your recipient list by **email** and **WhatsApp**. You run it yourself,
by hand, whenever a new issue is ready — it does nothing on its own and has
no schedule.

No programming knowledge needed to use it day-to-day. This README covers
everything.

---

## 1. One-time setup (do this once)

You'll need a computer with [Node.js](https://nodejs.org) installed (any
recent version) and this project's folder on it.

1. Open a terminal in this folder and install the tool's dependencies:
   ```
   npm install
   ```

2. Copy the settings template and fill in your details:
   ```
   cp .env.example .env
   ```
   Open `.env` in a text editor and fill in:
   - `GMAIL_USER` — the Gmail/Google Workspace address you're sending from.
   - `GMAIL_APP_PASSWORD` — **not** your normal Gmail password. Generate a
     16-character "App Password" at
     https://myaccount.google.com/apppasswords (you must have 2-Step
     Verification turned on for the Gmail account first).
   - `TEST_EMAIL` / `TEST_WHATSAPP` — your own email and WhatsApp number, so
     you can safely test sends on yourself before a real send.

   `.env` holds passwords, so it's never uploaded/shared — it's excluded
   from version control on purpose.

3. The first time you send a WhatsApp message, the tool will print a QR
   code in the terminal. Open WhatsApp on your phone, go to **Settings >
   Linked Devices > Link a Device**, and scan it. You only do this once —
   after that, your session is remembered on this computer.

---

## 2. Updating the recipient list (do this before every issue, as needed)

The recipient list is the **single source of truth** — it lives at:

```
data/recipients.xlsx     (preferred: an Excel file)
```
or
```
data/recipients.csv      (a CSV export from Excel/Google Sheets)
```

Use `data/recipients.sample.csv` as a template for the columns. Edit the
list in Excel or Google Sheets, then save/export it as `data/recipients.xlsx`
or `data/recipients.csv` in this folder.

Required columns (exact names, any order):

| Column   | What goes in it                                              |
|----------|----------------------------------------------------------------|
| Name     | Recipient's full name (used to personalize the message)       |
| Email    | Their email address                                            |
| WhatsApp | Their WhatsApp number **with country code**, e.g. `+919876543210` |
| Channel  | `Email`, `WhatsApp`, or `Both`                                  |
| OptIn    | `Yes` or `No` — only `Yes` rows are ever sent to                |

Notes:
- A row with `OptIn = No` is always skipped, silently.
- If someone's `Channel` includes a channel but their contact info for it
  looks invalid (bad email, missing country code), the tool skips **just
  that channel** for them and tells you why — it won't crash the whole run.
- You can add/remove people anytime by editing this file. No code changes
  needed.

---

## 3. Hosting the issue PDF

Because PDFs can be large and cause email bounces, this tool sends a
**link** to the PDF rather than attaching it. Recommended: upload the PDF
to Google Drive, right-click it → **Share** → **Anyone with the link →
Viewer**, then copy that link. (Dropbox or a page on your own website work
the same way.)

You'll pass this link to the tool with `--pdf-link` each time you send an
issue.

---

## 4. Sending an issue

All commands are run from this folder in a terminal, using
`node src/send.js`.

### Step 1 — Dry run (always do this first)

Shows exactly who would receive what, on which channel — **nothing is
actually sent**:

```
node src/send.js --issue "CatIndia - August 2026" --pdf-link "https://drive.google.com/..." --dry-run
```

Check the list looks right (right people, right channels) before going
further.

### Step 2 — Test on yourself

Sends only to the `TEST_EMAIL` / `TEST_WHATSAPP` contacts set in `.env`,
ignoring the real recipient list entirely:

```
node src/send.js --issue "CatIndia - August 2026" --pdf-link "https://drive.google.com/..." --test
```

Check the email and WhatsApp message land correctly, look right, and the
link works.

### Step 3 — The real send

```
node src/send.js --issue "CatIndia - August 2026" --pdf-link "https://drive.google.com/..."
```

The tool sends in small batches with short pauses between messages (to
avoid tripping spam/rate limits), and prints a running log to the screen as
it goes. At the end you'll see a summary like:

```
=== Summary for "CatIndia - August 2026" ===
Email:    sent=180 failed=2 skipped(already sent)=0
WhatsApp: sent=140 failed=1 skipped(already sent)=0
```

**If something fails partway through (e.g. your internet drops), just
re-run the exact same command.** Every send is logged to
`logs/sendlog.csv`, and the tool automatically skips anyone it already
successfully reached for that issue — it only retries the failures and new
additions. It's always safe to re-run.

### Other useful options

- `--only email` or `--only whatsapp` — send through just one channel.
- `--file path/to/list.xlsx` — use a recipient file somewhere other than
  the default `data/recipients.xlsx` / `data/recipients.csv`.
- `--help` — show all options.

---

## 5. Checking what was sent

Every send attempt (success or failure) is recorded in
`logs/sendlog.csv` — open it in Excel to see, for each issue: who, which
channel, when, and whether it succeeded. This file is the record used to
avoid double-sending on re-runs, so don't delete or edit it by hand.

---

## 6. Adjusting sending speed

In `.env`:

- `BATCH_SIZE` — how many messages to send before a longer pause (default 20).
- `DELAY_BETWEEN_SENDS_MS` — pause between individual messages, in
  milliseconds (default 4000 = 4 seconds).
- `DELAY_BETWEEN_BATCHES_MS` — longer pause between batches (default 30000
  = 30 seconds).

The defaults are conservative on purpose — CatIndia only goes out 3 times a
year, so there's no rush, and slower sending is much less likely to get
your Gmail account or WhatsApp number flagged.

---

## 7. About the WhatsApp route

This tool uses your own WhatsApp number via WhatsApp Web automation
(no business account, no approval process, quick to set up). This is a
reasonable trade-off for a periodic (3x/year), moderate-sized list, but
carries a small risk: sending too fast, or too often, from a personal
number can get it temporarily restricted by WhatsApp. Keep the default
delays, send in batches rather than "all at once across two lists in the
same hour," and avoid running a full send more than once for the same
issue.

If the recipient list grows substantially or you want a more bulletproof
setup, the alternative is the official WhatsApp Business Platform (Cloud
API) via a provider like AiSensy, Interakt, or Gupshup — this requires
business verification and an approved message template, but removes the
ban risk entirely. That would replace `src/whatsappSender.js`; everything
else in this tool (recipient list, email, logging, dry-run) stays the same.

---

## 8. Project layout (for reference)

```
data/
  recipients.sample.csv   Template showing the required columns
  recipients.xlsx / .csv  Your real recipient list (you create this)
src/
  recipients.js           Reads and validates the recipient list
  logger.js               Records every send attempt; powers safe re-runs
  emailSender.js           Builds and sends the personalized email
  whatsappSender.js        Builds and sends the WhatsApp message
  send.js                  The command you run — ties everything together
logs/
  sendlog.csv              Full history of every send attempt
.env                        Your credentials and settings (not shared/committed)
.env.example                 Template for .env
```
