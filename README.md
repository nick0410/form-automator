# Form Automator - Chrome Extension

A Chrome extension that saves your info once and auto-fills Google Forms instantly. No more typing the same attendance/feedback details again and again.

Built for students tired of filling repetitive Google Forms daily.

---

## Features

- **Scan Form** — Automatically detects all questions and their types (text, checkbox, radio, dropdown, etc.)
- **Save Once** — Store your answers once, reuse them every time
- **One-Click Fill** — Open any Google Form and fill it instantly
- **Smart Matching** — Partial text matching so "Roll No" matches "Enter your Roll Number"
- **Type Detection** — Shows whether a field is Text, Checkbox, Radio, Dropdown, Scale, or Textarea
- **Edit Anytime** — Click the edit button to update any saved value

---

## Installation

Since this extension is not on the Chrome Web Store, you need to install it manually:

1. **Download this repo**
   - Click the green **Code** button above → **Download ZIP**
   - Extract the ZIP to a folder

2. **Open Chrome Extensions**
   - Go to `chrome://extensions/` in your browser
   - Turn ON **Developer mode** (top-right toggle)

3. **Load the extension**
   - Click **"Load unpacked"**
   - Select the extracted folder (the one containing `manifest.json`)

4. **Done!** The extension icon will appear in your toolbar.

---

## How to Use

1. **Open a Google Form** in Chrome
2. Click the **Form Automator** extension icon
3. Click **SCAN FORM** — it will detect all questions and their types
4. Click the **edit (pencil)** button on each field to fill in your answers
5. Click **FILL FORM NOW** — all fields get filled instantly

Your saved answers persist across sessions. Next time, just open the form and hit fill.

---

## Supported Field Types

| Type | Description |
|------|-------------|
| TEXT | Short answer inputs (name, roll no, email, etc.) |
| TEXTAREA | Long answer / paragraph inputs |
| CHECKBOX | Multiple selection (tick boxes) |
| RADIO | Single selection (multiple choice) |
| DROPDOWN | Select from a dropdown list |
| SCALE | Linear scale ratings (1-5) |

---

## Screenshots

_Extension popup with scanned fields and type badges_

---

## Tech Stack

- Manifest V3 (Chrome Extension)
- Vanilla JavaScript
- Chrome Storage API

---

## License

MIT — Free to use, modify, and share.
