"""Puts the last reviewed questions in place before the site is built
(.arch/0010, D10). image.yml runs it, with GITHUB_TOKEN and
GITHUB_REPOSITORY set, in a full clone:

    python3 tools/loksewa/reviewed.py

A commit on main that touches the questions is reviewed if it is the merge
(or squash) of a pull request whose `content` check passed. The newest such
commit whose questions still pass the checks today is the one published; with
none, no questions are. So a direct push to the questions is not published,
and nothing here stops the rest of the site from being deployed: questions
that do not build are passed over, and when GitHub's API does not answer, the
commits found reviewed by earlier runs (KNOWN, kept in the workflow's cache)
still count.
"""
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.request

QUESTIONS = "apps/tools/content/loksewa/questions"
KNOWN = ".loksewa-reviewed"


def git(*args):
    return subprocess.run(["git", *args], capture_output=True, text=True, check=True).stdout


def api(path):
    request = urllib.request.Request(
        f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}{path}",
        headers={"Authorization": f"Bearer {os.environ['GITHUB_TOKEN']}", "Accept": "application/vnd.github+json"},
    )
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=20) as r:
                return json.load(r)
        except OSError:
            if attempt == 2:
                raise
            time.sleep(5)


def reviewed(sha, ask=api):
    """Whether this commit is the merge of a pull request that passed `content`."""
    for pull in ask(f"/commits/{sha}/pulls"):
        if pull["merged_at"] and pull["merge_commit_sha"] == sha and pull["base"]["ref"] == "main":
            runs = ask(f"/commits/{pull['head']['sha']}/check-runs?check_name=content&filter=latest")["check_runs"]
            if any(r["conclusion"] == "success" and r["app"]["slug"] == "github-actions" for r in runs):
                return True
    return False


def place(sha):
    """Makes the questions in the working tree those of a commit, or none."""
    shutil.rmtree(QUESTIONS, ignore_errors=True)
    os.makedirs(QUESTIONS)
    if sha and git("ls-tree", sha, "--", QUESTIONS):
        archive = subprocess.run(["git", "archive", sha, "--", QUESTIONS], capture_output=True, check=True).stdout
        subprocess.run(["tar", "-x"], input=archive, check=True)


def passes():
    """Whether the questions in place pass the checks, and the site builds with them."""
    return all(
        subprocess.run(command).returncode == 0
        for command in (["node", "apps/tools/scripts/check-loksewa.mjs"], ["npm", "run", "build", "--silent", "--workspace", "@patro/tools"])
    )


def known():
    try:
        with open(KNOWN) as f:
            return f.read().split()
    except FileNotFoundError:
        return []


def main(ask=api, check=passes):
    os.chdir(git("rev-parse", "--show-toplevel").strip())
    touched = git("log", "--first-parent", "--format=%H", "--", QUESTIONS).split()
    found, answers = known(), True
    for sha in touched:
        if sha not in found and answers:
            try:
                if reviewed(sha, ask):
                    found.append(sha)
            except Exception as e:  # An outage, or an answer that is not what the API documents.
                answers = False
                print(f"::warning::GitHub's API did not answer ({e!r}): only questions already known to be reviewed are published")
        if sha not in found:
            print(f"::warning::{sha[:12]} changed the questions outside a reviewed pull request: not published")
            continue
        place(sha)
        if check():
            with open(KNOWN, "w") as f:
                f.write("\n".join(found) + "\n")
            print(f"questions as reviewed in {sha[:12]}")
            return sha
        print(f"::warning::the questions reviewed in {sha[:12]} do not pass the checks or do not build: not published")
    place(None)
    print("no reviewed questions yet")
    return None


if __name__ == "__main__":
    main()
    sys.exit(0)
