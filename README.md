# DEANNA'S MOTHER & CHILD CARE

Automation apps for the business, starting with automated client Q&A
collation.

## App 1: Automated Q&A Collator (Email + WhatsApp)

Clients email questions or post them in the parent WhatsApp group. This
tool reads those messages, pulls out each **question**, along with the
asker's **name, phone number, and email** where available, sorts
everything into an **Excel file grouped by theme**, so staff can work
through them theme-by-theme instead of hunting through inboxes and chats.

### How it works

1. **Email source** (`qa_automation/email_source.py`) — connects to the
   business mailbox over IMAP and reads unread messages. Works with
   Gmail (via an [App Password](https://myaccount.google.com/apppasswords))
   or any standard IMAP provider.
2. **WhatsApp source** (`qa_automation/whatsapp_source.py`) — parses a
   chat export file. WhatsApp has no free API for reading group
   messages automatically, so the practical flow is: open the parent
   group chat → **⋮ → More → Export chat → Without Media** → save the
   `.txt` file → feed it to this tool.
3. **Extraction** (`qa_automation/extractor.py`) — splits each message
   into sentences and keeps the ones that are actually questions (end in
   `?`, or open with a word like "what/is/can/could…"), and pulls out
   any phone number or email address in the message/sender.
4. **Classification** (`qa_automation/classifier.py`) — buckets each
   question into a theme (Enrollment & Fees, Health & Medical, Feeding &
   Nutrition, Sleep & Naptime, Safety & Security, Schedule & Hours,
   Activities & Curriculum, Staff & Facility, or General) using the
   keyword rules in `qa_automation/config.py`. Edit that file to tune
   which words map to which theme.
5. **Excel export** (`qa_automation/excel_writer.py`) — writes a
   workbook with a **Summary** sheet (question count per theme) and a
   **Questions by Theme** sheet, where questions are grouped under a
   themed header block with Name / Phone / Email / Question / Source /
   Date Received columns.

### Setup

```bash
pip install -r requirements.txt
cp .env.example .env   # then fill in EMAIL_USER / EMAIL_PASSWORD for the email source
```

### Usage

```bash
# From a WhatsApp export only
python -m qa_automation.main --whatsapp parents_group_export.txt

# From email only (reads unread messages from the mailbox in .env)
python -m qa_automation.main --email

# Combine both sources into one report, with a custom output path
python -m qa_automation.main --whatsapp parents_group_export.txt --email --out this_weeks_questions.xlsx
```

Running the email source multiple times is safe: messages are read via
`BODY.PEEK[]` and left marked unread by default, so nothing is
skipped or lost between runs (pass `mark_as_read=True` in
`fetch_email_questions()` if you'd rather have it mark messages read as
it processes them).

### Running the tests

```bash
python -m unittest discover -s tests -v
```

A sample WhatsApp export lives at `tests/fixtures/sample_whatsapp_export.txt`
if you want to try the pipeline without real data.

### Scheduling it (optional)

For a hands-off setup, run the command above on a cron job (e.g. every
morning) and have it drop the `.xlsx` report into a shared Drive folder
or email it to staff.
