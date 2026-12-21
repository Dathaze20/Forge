# Golden Gems Draft Assistant (Chrome extension)

A personal, unpublished Manifest V3 Chrome extension that turns research you have already gathered into a sourced, Golden Gems style rough draft. It is completely separate from the Forge PWA in this repository and does not affect it.

## What it does

- Click the toolbar icon (or open `draft.html?subject=<topic>` directly) to start a draft.
- Paste your research dossier - notes, quotes, and the real links that back them up.
- Every specific fact in the generated draft (name, date, number, quote, dollar amount) carries its exact source link from your dossier, or is marked `[UNVERIFIED]` if it cannot be traced to one. Nothing is invented.
- A `SOURCES` list is appended at the end with every link actually cited.
- The status line shows `DONE` when generation finishes, so the draft text is ready to copy.
- A **Download .md** button saves the draft as a Markdown file.

## What it deliberately does not do

- It does not search the web or read your other tabs. It only ever works from what you paste into the dossier box.
- It does not add any new permission beyond `storage` (to remember your API key on this device) and does not touch your browsing data.

## Install (unpacked, for personal use)

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this `chrome-extension/` folder.
4. Click the extension's toolbar icon to open the draft page, or pin it for quicker access.

## Using it

1. Paste your Gemini API key once (get a free one at [aistudio.google.com/apikey](https://aistudio.google.com/apikey)) and click **Save**. It is stored only in this browser via `chrome.storage.local`, never sent anywhere except directly to Google's Gemini API.
2. Enter a subject, or open the page with `?subject=<topic>` already in the URL to prefill it.
3. Paste your research dossier, with real links next to the facts you want cited.
4. Click **Generate Draft**. The status line shows `DONE` when finished.
5. Review the draft, then **Download .md** if you want a file, or copy the text directly from the page.

## Privacy

Your API key and dossier text stay on this device and go directly to Google's Gemini API over HTTPS. Nothing is sent to any other server, including no server operated by this project.
