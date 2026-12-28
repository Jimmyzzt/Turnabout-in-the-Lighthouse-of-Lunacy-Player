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


def build_update(base, tag, sha, package):
    """Make an overlay for the directory containing Play.html."""
    def tree(ref):
        lines = output("git", "ls-tree", "-r", ref + ":Lighthouse").splitlines()
        return {line.split("\t", 1)[1]: line.split()[2] for line in lines}

    old, new = tree("refs/tags/" + base), tree(sha)
    if old.keys() - new.keys():
        raise SystemExit("An overlay cannot remove files. Publish without --from-tag.")
    changed = [name for name in new if old.get(name) != new[name]]
    if not changed:
        raise SystemExit("No player changes to package")
    patch = package.with_name(f"Lighthouse-update-{base}-to-{tag}.zip")
    with zipfile.ZipFile(package) as full, zipfile.ZipFile(patch, "w", zipfile.ZIP_DEFLATED) as update:
        for name in changed:
            update.writestr(name, full.read("Lighthouse/" + name))
    with zipfile.ZipFile(patch) as update:
        for name in update.namelist():
            old[name] = subprocess.check_output(
                ["git", "hash-object", "--stdin"], input=update.read(name), encoding=None
            ).decode().strip()
    if old != new:
        raise SystemExit("Patched file hashes differ from the target commit")
    print("Verified overlay:", changed, flush=True)
    return patch


def main():
    os.chdir(Path(__file__).resolve().parents[1])
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tag", help="e.g. v1.2.0")
    parser.add_argument("--from-tag", help="Also build an overlay from this local release tag")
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
        packages = [package]
        if args.from_tag:
            packages.append(build_update(args.from_tag, tag, sha, package))
        digests = {}
        for asset in packages:
            with asset.open("rb") as stream:
                digests[asset.name] = "sha256:" + hashlib.file_digest(stream, "sha256").hexdigest()
            print(asset.name, asset.stat().st_size, digests[asset.name], flush=True)
        run("gh", "release", "create", tag, *map(str, packages), "--repo", repo, "--draft",
            "--target", sha, "--title", "Turnabout in the Lighthouse of Lunacy · " + tag,
            "--notes-file", str(notes))
        draft = json.loads(output("gh", "release", "view", tag, "--repo", repo,
                                  "--json", "assets,isDraft,targetCommitish"))
        assets = draft["assets"]
        if not (draft["isDraft"] and draft["targetCommitish"] == sha
                and {a["name"]: a.get("digest") for a in assets} == digests):
            raise SystemExit("Draft verification failed. Inspect the draft before retrying.")
        run("gh", "release", "edit", tag, "--repo", repo, "--draft=false", "--latest")
        if output("gh", "api", f"repos/{repo}/releases/latest", "--jq", ".tag_name") != tag:
            raise SystemExit("Check the latest release on GitHub.")
        print(f"https://github.com/{repo}/releases/tag/{tag}")


if __name__ == "__main__":
    main()
