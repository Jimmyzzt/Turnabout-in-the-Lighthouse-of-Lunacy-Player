# Publishing an offline release

To include an incremental ZIP, fetch release tags with `git fetch --tags` and run e.g. `python tools/release.py v1.4.0 --from-tag v1.3.0`. The update extracts beside Play.html. The script checks the resulting file hashes and refuses overlays requiring deletions.

Use Python 3.11+, Git, Node.js and GitHub CLI signed in with release access. From the repository root, create a bilingual notes file such as `releases/v1.3.0.md`. Run `node tools/localize.cjs` after editing translations. Review and test the player, then commit and push the changes and notes to main.

Run `python tools/release.py v1.3.0` with the new version. This publishes immediately after the draft passes verification. Only the committed Lighthouse directory is packaged. The script checks the remote commit, rebuilds translations, tests the ZIP, compares the uploaded SHA-256 digest and checks the latest release. Temporary files are cleaned up automatically.

If an upload fails, inspect the draft on GitHub before retrying. Do not reuse a published tag. To roll back the download link, mark the previous release as latest.
