# <img src="public/icons/icon48.png" alt="BaitAudit Logo" width="28" align="top" /> BaitAudit – Chrome Extension (Phishing Checker with Custom LLM)

**BaitAudit** is a Chrome Extension (Manifest V3) that extracts security-relevant DOM signals from the currently active webpage in a token-efficient way and analyzes them for phishing indicators in real time using any OpenAI-compatible Custom LLM (e.g., OpenAI, local Ollama, LiteLLM, OpenRouter, vLLM).

---

## How It Works & Preview

### 1. 1-Click Check of the Active Webpage
From the extension icon in the browser toolbar, BaitAudit immediately displays the active target domain along with its encryption status (`HTTPS` / `HTTP`). With a single click on **Check Page** (*Seite prüfen*), security-relevant DOM signals are extracted and sent to the configured LLM.

![BaitAudit 1-Click Check Overview](docs/Demo_Plugin_Overview.png)

### 2. Compact Traffic-Light Result & Risk Score
After analysis, BaitAudit presents an easy-to-scan traffic-light assessment (**Green / Safe**, **Yellow / Suspicious**, **Red / Phishing**) including a numeric **Risk Score (`0–100`)** and a concise one-line summary.

![BaitAudit Traffic-Light Result in Browser](docs/Result_Overview.png)

### 3. Deep-Dive Analysis & Custom LLM Configuration
Clicking **Show Details** (*Details anzeigen*) reveals all identified indicators (red flags), the model's detailed technical reasoning, and a summary of inspected DOM signals. Clicking the **gear icon** lets you configure and test any OpenAI-compatible endpoint.

| Analysis Details | Custom LLM Settings |
| :---: | :---: |
| <img src="docs/Result_Detail.png" alt="BaitAudit Analysis Details" width="360" /> | <img src="docs/LLM_Settings.png" alt="BaitAudit LLM Settings" width="360" /> |
| Breakdown of detected indicators, technical LLM reasoning, and statistics of inspected DOM elements. | Configuration for Base URL, optional API Key (with show/hide toggle), model name, presets, and live connection test. |

---

## Features

- **1-Click Check:** Inspects the active tab with a single click and multi-step real-time status feedback (`Extracting DOM…` → `Querying LLM…`).
- **Traffic-Light Indicator:** Clear visual risk rating (**Green / Safe**, **Yellow / Suspicious**, **Red / Phishing**) including a Risk Score (`0–100`) and one-line verdict.
- **On-Demand Detail View:** Compact default popup with a **Show Details** button for specific red flags/indicators and the LLM's technical reasoning.
- **Token-Efficient DOM Extraction:** Never sends raw unfiltered HTML — selectively extracts URL signals, meta tags, forms (including cross-origin actions and form-less password inputs), link text-vs-`href` domain mismatches, iframes, external script URLs, and cleaned visible page text (capped at 3,000 characters).
- **Privacy-Conscious Sharing:** Removes URL credentials, query values, and fragments from extracted URLs, retaining only redacted names of common redirect parameters as risk signals. It also redacts email addresses and phone-like text before sending signals to the configured LLM. Pattern-based redaction cannot guarantee removal of all personal data, so only use an endpoint you trust.
- **Independent Local Risk Checks:** Local findings are displayed separately from the LLM's assessment. A cross-domain password form or a combination of weaker signals (mismatched links, suspicious link schemes, or common direct prompt-injection phrases) can raise the risk rating; an isolated weak signal does not override the model. These heuristics can miss attacks or raise false alarms and are not proof of phishing.
- **CORS-Free Background Service Worker:** All API calls to `{baseUrl}/chat/completions` run isolated in the Manifest V3 service worker with timeout handling, automatic fallback for local LLMs, and a built-in connection test.

---

## Installation in Google Chrome / Brave / Edge

1. Run `pnpm build` to generate the production-ready `dist/` directory.
2. Open `chrome://extensions` in your browser.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `dist/` folder.
5. Open the BaitAudit popup, click the **gear icon** in the top-right corner, and enter your **LLM Base URL**, optional **API Key**, and **Model Name** ([configuration view](docs/LLM_Settings.png)).

---

## Local Phishing Test Page

The repository includes a harmless demo phishing page at [test/test-phising.html](test/test-phising.html) (featuring simulated urgency, a cross-origin form action, a suspicious external script, and a mismatched link destination) so you can test detection locally:

```bash
# Start a local test server (e.g., with Python)
python3 -m http.server 8080 --directory test
```

Then open `http://localhost:8080/test-phising.html` in Chrome and run a check in BaitAudit. *(Note: If you open the file directly via `file://`, enable **Allow access to file URLs** in the extension's details under `chrome://extensions`.)*

---

## Development & Build

```bash
# Install dependencies
pnpm install

# Run unit tests
pnpm test

# Build production bundle for Chrome (outputs to dist/)
pnpm build
```
