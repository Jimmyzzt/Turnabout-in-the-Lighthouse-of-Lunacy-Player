# Lighthouse translation guide

The editable catalogs live here. The game includes the compiled translations in Lighthouse/Player/translations.js and Lighthouse/Player/author-hints.js. These catalogs contain spoilers.

## Author hints

The source is Blackrune’s [original AAO walkthrough](https://web.archive.org/web/20240711041550/http://www.aaonline.fr/forum/viewtopic.php?t=13616). In `author-hints.json`, each act contains sections of the form `[English title, Chinese title, rows]`. Each row contains a disclosure label, the English original and the Chinese translation. Keep hints and solutions separate. Preserve English input strings and match in-game choice labels. Rebuild with the same command as the other catalogs.

## Evidence images

Edit `evidence-images.json` using the exact image filename, including its numeric suffix. Keep updated reports separate to avoid revealing later clues. Start a line with `>` for handwritten notes. Use `\n` for line breaks. Images without an entry show no overlay. Run `node tools/localize.cjs` from the repository root to rebuild the offline catalog.

## Workflow

1. Read glossary.json first. Its candidates are suggestions for review. They do not automatically replace text in the game. Record agreed Chinese terminology and context in the glossary.
2. Edit only zh in act1.json, act2.json, act3.json, act_delta.json, act_omicron.json and ui.json. Empty translations fall back to English. Work in UTF-8. Keep English source, speaker hints, field names and IDs intact.
3. From the project root, run `node tools/localize.cjs`. The compiler checks the English source, keys, anonymous names, control tags and placeholders before writing the browser file. This command needs the existing Lighthouse/Player/acts folder. It does not need a server.
4. Save your progress before refreshing the player. Open Lighthouse/Play.html in Chrome, choose a language, and use T to compare. The current line finishes typing before it changes language. Check the nameplate, text wrapping, history, options and saves.
5. Share the complete Lighthouse folder after testing.

## Catalog keys

- frames uses frame IDs. Keep AAO control tags exactly as written and in order. Preserve intentional pauses, colors, variable substitutions and line breaks where possible. A control-only frame needs no translation. Aim for three short lines in the 256 px text box.
- speaker is context only. For an explicit alias use speakers with its frame ID. For ordinary nameplates use profiles short_name. Never reveal a hidden identity. Use long_name for the full profile.
- profiles and evidence use original record IDs. Metadata, descriptions and page0, page1, etc. refer to the displayed entry and text check pages. Text embedded in images needs separate art editing.
- choices uses frame ID and zero-based answer position. Keep placeholders such as {tx3time1}. variables contains display variants of literal values. The actual variables and answer checks stay in English. Review puzzles and wordplay manually.
- locations uses scene ID, moves uses scene ID and zero-based destination position, and topics uses scene, dialogue and topic IDs.
- ui.engine covers the original language tables and ui.interface covers browser controls. Some debug and plugin-generated text can remain in English.
