"""Publish the pushed main commit as a verified offline release (Python 3.11+)."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import zipfile


def output(*args):
    return subprocess.check_output(args, encoding="utf-8").strip()


def run(*args):
    subprocess.run(args, check=True)


def main():
    os.chdir(Path(__file__).resolve().parents[1])
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tag", help="e.g. v1.2.0")
    parser.add_argument("--notes", type=Path, help="UTF-8 Markdown release notes")
    args = parser.parse_args()
    tag = args.tag
    if not re.fullmatch(r"v\d+\.\d+\.\d+", tag):
        parser.error("Use a tag like v1.2.0")
    notes = args.notes or Path("releases", tag + ".md")
    if not notes.is_file():
        parser.error(f"Missing release notes: {notes}")

    repo = "Jimmyzzt/Turnabout-in-the-Lighthouse-of-Lunacy-Player"
    sha = output("git", "rev-parse", "HEAD")
    if output("git", "status", "--porcelain", "--", "Lighthouse", "Localization", "tools"):
        parser.error("Commit player, source and tool changes before publishing.")
    if output("gh", "api", f"repos/{repo}/commits/main", "--jq", ".sha") != sha:
        parser.error("Push HEAD to main before publishing.")
    if output("git", "ls-files", ".archive"):
        parser.error("The private archive must not be tracked.")
    run("node", "tools/localize.cjs")
    if output("git", "status", "--porcelain", "--", "Lighthouse", "Localization"):
        parser.error("Generated files changed. Review, commit and push them first.")

    with tempfile.TemporaryDirectory(prefix="lighthouse-") as tmp:
        package = Path(tmp, "Lighthouse.zip")
        run("git", "archive", "--format=zip", "-6", "-o", str(package), sha, "Lighthouse")
        with zipfile.ZipFile(package) as archive:
            names = archive.namelist()
            if any(".archive" in Path(n).parts for n in names) or archive.testzip():
                raise SystemExit("Invalid ZIP contents")
            for name in ["Play.html", "Player/player.html", "Player/translations.js",
                         "Player/author-hints.js", "Player/hint-viewer.js"]:
                archive.getinfo("Lighthouse/" + name)
            if sum(n.startswith("Lighthouse/Player/acts/") and n.endswith(".js") for n in names) != 5:
                raise SystemExit("Expected all five acts")
        with package.open("rb") as stream:
            digest = "sha256:" + hashlib.file_digest(stream, "sha256").hexdigest()
        print(package.stat().st_size, digest, flush=True)
        run("gh", "release", "create", tag, str(package), "--repo", repo, "--draft",
            "--target", sha, "--title", "Turnabout in the Lighthouse of Lunacy · " + tag,
            "--notes-file", str(notes))
        draft = json.loads(output("gh", "release", "view", tag, "--repo", repo,
                                  "--json", "assets,isDraft,targetCommitish"))
        assets = draft["assets"]
        if not (draft["isDraft"] and draft["targetCommitish"] == sha and len(assets) == 1
                and assets[0]["name"] == package.name and assets[0].get("digest") == digest):
            raise SystemExit("Draft verification failed. Inspect the draft before retrying.")
        run("gh", "release", "edit", tag, "--repo", repo, "--draft=false", "--latest")
        if output("gh", "api", f"repos/{repo}/releases/latest", "--jq", ".tag_name") != tag:
            raise SystemExit("Check the latest release on GitHub.")
        print(f"https://github.com/{repo}/releases/tag/{tag}")


if __name__ == "__main__":
    main()
