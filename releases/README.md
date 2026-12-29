# Publishing an offline release

Commit the player, regenerated translations and bilingual notes in releases/vX.Y.Z.md to main. Push main first. Then push a new version tag at the same commit, for example:

    git tag v1.5.1
    git push origin v1.5.1

GitHub Actions runs tools/release.py. It checks main and generated files, tests the full ZIP and verifies the cumulative overlay against every supported version tag. Only changed and new player files are included in Lighthouse-update.zip. If old files must be deleted, raise the minimum tag in the workflow and update the README and release notes. The script omits empty overlays.

Each download uses one GitHub release asset. Gameplay is offline. The full ZIP is about 470 MB. No hosting or runtime calls are required. If packaging or upload fails, the previous release remains available. Check Actions and any unpublished draft before retrying. To roll back, mark the previous release as latest.

For manual fallback before pushing a tag, fetch all tags, sign in with gh and run python tools/release.py vX.Y.Z --from-tag v1.3.0 with Python 3.11+, Git and Node.js. Do not trigger both paths for the same version.
