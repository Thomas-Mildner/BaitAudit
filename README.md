# BaitAudit – Chrome Extension (Phishing-Checker mit Custom LLM)

**BaitAudit** ist eine Chrome Extension (Manifest V3), die den DOM-Quellcode der aktuell geöffneten Webseite token-effizient extrahiert und über ein frei konfigurierbares, OpenAI-kompatibles Custom LLM (z. B. OpenAI, lokales Ollama, LiteLLM, OpenRouter, vLLM) auf Phishing-Merkmale analysiert.

## Features
- **1-Click Check:** Prüft die aktive Seite per Klick mit Echtzeit-Statusanzeige (`Extrahiere DOM…` → `Frage LLM ab…`).
- **Ampel-Indikator:** Klare visuelle Risikobewertung (**Grün / Safe**, **Gelb / Suspicious**, **Rot / Phishing**) inkl. Risk-Score (`0–100`) und Kurzfazit.
- **Detailansicht auf Abruf:** Kompakte Standardansicht mit **„Details anzeigen“**-Button für konkrete Red Flags/Indikatoren und die technische Begründung des LLMs.
- **Token-effiziente DOM-Extraktion:** Kein Versand von ungefiltertem Roh-HTML – extrahiert gezielt URL-Signale, Meta-Tags, Formulare (inkl. formularloser Passwortfelder), Domain-Mismatches bei Links, Iframes, externe Script-Quellen und bereinigten sichtbaren Seitentext (max. 3.000 Zeichen).
- **CORS-freier Background Service Worker:** Alle API-Aufrufe an `{baseUrl}/chat/completions` laufen isoliert im Manifest-V3-Service-Worker inkl. Timeout, Fallback für lokale LLMs und Verbindungstest.

## Entwicklung & Build

```bash
# Abhängigkeiten installieren
pnpm install

# Unit-Tests ausführen
pnpm test

# Produktions-Build für Chrome erstellen (Ausgabe in dist/)
pnpm build
```

## Installation in Google Chrome / Brave / Edge

1. Führe `pnpm build` aus, um das `dist/`-Verzeichnis zu erzeugen.
2. Öffne `chrome://extensions` im Browser.
3. Aktiviere oben rechts den **Entwicklermodus** (*Developer mode*).
4. Klicke auf **Entpackte Erweiterung laden** (*Load unpacked*) und wähle den Ordner `dist/` aus.
5. Öffne das BaitAudit-Popup, klicke oben rechts auf das **Zahnrad-Icon** und hinterlege deine LLM Base URL, optional deinen API Key sowie den gewünschten Modellnamen.

