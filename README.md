# <img src="public/icons/icon48.png" alt="BaitAudit Logo" width="28" align="top" /> BaitAudit – Chrome Extension (Phishing-Checker mit Custom LLM)

**BaitAudit** ist eine Chrome Extension (Manifest V3), die den DOM-Quellcode der aktuell geöffneten Webseite token-effizient extrahiert und über ein frei konfigurierbares, OpenAI-kompatibles Custom LLM (z. B. OpenAI, lokales Ollama, LiteLLM, OpenRouter, vLLM) in Echtzeit auf Phishing-Merkmale analysiert.

---

## Funktionsweise & Vorschau

### 1. 1-Click Check der aktiven Webseite
Über das Extension-Icon in der Browser-Toolbar zeigt BaitAudit sofort die aktive Ziel-Domain inklusive Verschlüsselungsstatus (`HTTPS` / `HTTP`) an. Mit einem Klick auf **„Seite prüfen“** werden sicherheitsrelevante DOM-Signale extrahiert und an das konfigurierte LLM gesendet.

![BaitAudit 1-Click Check Übersicht](docs/Demo_Plugin_Overview.png)

### 2. Kompaktes Ampel-Ergebnis & Risk-Score
Nach der Analyse liefert BaitAudit eine sofort erfassbare Einschätzung nach dem Ampel-Prinzip (**Grün / Safe**, **Gelb / Suspicious**, **Rot / Phishing**) inklusive numerischem **Risk-Score (`0–100`)** und einem prägnanten Einzeiler-Fazit.

![BaitAudit Ampel-Ergebnis im Browser](docs/Result_Overview.png)

### 3. Tiefenanalyse & Custom-LLM-Konfiguration
Über **„Details anzeigen“** lassen sich alle identifizierten Indikatoren (Red Flags), die ausführliche technische Begründung des Modells sowie die Anzahl geprüfter DOM-Signale einsehen. Über das **Zahnrad-Icon** wird jeder beliebige OpenAI-kompatible Endpunkt konfiguriert und direkt getestet.

| Analyse-Details (`Details anzeigen`) | Custom LLM-Einstellungen (`Settings`) |
| :---: | :---: |
| <img src="docs/Result_Detail.png" alt="BaitAudit Analyse-Details" width="360" /> | <img src="docs/LLM_Settings.png" alt="BaitAudit LLM-Einstellungen" width="360" /> |
| Aufschlüsselung der gefundenen Indikatoren, technische LLM-Begründung und Statistik der geprüften DOM-Elemente. | Konfiguration von Base URL, optionalem API Key (mit Show/Hide-Toggle), Modellname, Presets und Live-Verbindungstest. |

---

## Features

- **1-Click Check:** Prüft die aktive Seite per Klick mit mehrstufiger Echtzeit-Statusanzeige (`Extrahiere DOM…` → `Frage LLM ab…`).
- **Ampel-Indikator:** Klare visuelle Risikobewertung (**Grün / Safe**, **Gelb / Suspicious**, **Rot / Phishing**) inkl. Risk-Score (`0–100`) und Kurzfazit.
- **Detailansicht auf Abruf:** Kompakte Standardansicht mit **„Details anzeigen“**-Button für konkrete Red Flags/Indikatoren und die technische Begründung des LLMs.
- **Token-effiziente DOM-Extraktion:** Kein Versand von ungefiltertem Roh-HTML – extrahiert gezielt URL-Signale, Meta-Tags, Formulare (inkl. Cross-Origin-Actions & formularloser Passwortfelder), Domain-Mismatches bei Links, Iframes, externe Script-Quellen und bereinigten sichtbaren Seitentext (max. 3.000 Zeichen).
- **CORS-freier Background Service Worker:** Alle API-Aufrufe an `{baseUrl}/chat/completions` laufen isoliert im Manifest-V3-Service-Worker inkl. Timeout, automatischem Fallback für lokale LLMs und integriertem Verbindungstest.

---

## Installation in Google Chrome / Brave / Edge

1. Führe `pnpm build` aus, um das produktionsfertige `dist/`-Verzeichnis zu erzeugen.
2. Öffne `chrome://extensions` im Browser.
3. Aktiviere oben rechts den **Entwicklermodus** (*Developer mode*).
4. Klicke auf **Entpackte Erweiterung laden** (*Load unpacked*) und wähle den Ordner `dist/` aus.
5. Öffne das BaitAudit-Popup, klicke oben rechts auf das **Zahnrad-Icon** und hinterlege deine **LLM Base URL**, optional deinen **API Key** sowie den gewünschten **Model Name** ([Konfigurationsansicht](docs/LLM_Settings.png)).

---

## Lokaler Phishing-Funktionstest

Im Repository liegt unter [test/test-phising.html](test/test-phising.html) eine ungefährliche Demo-Phishing-Seite bereit (mit simulierter Dringlichkeit, Cross-Origin-Formular-Action, verdächtigem externem Script und abweichendem Link-Ziel), um die Erkennung direkt auszuprobieren:

```bash
# Lokalen Test-Server starten (z. B. mit Python)
python3 -m http.server 8080 --directory test
```

Öffne anschließend `http://localhost:8080/test-phising.html` in Chrome und starte **„Seite prüfen“** in BaitAudit. *(Hinweis: Falls du die Datei direkt per `file://` öffnest, aktiviere in den Detail-Einstellungen der Erweiterung unter `chrome://extensions` die Option „Zugriff auf Datei-URLs zulassen“.)*

---

## Entwicklung & Build

```bash
# Abhängigkeiten installieren
pnpm install

# Unit-Tests ausführen
pnpm test

# Produktions-Build für Chrome erstellen (Ausgabe in dist/)
pnpm build
```
