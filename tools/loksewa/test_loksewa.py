"""python3 -m unittest discover tools/loksewa"""
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

import reviewed
import source
import syllabi

TEXT = """
                                  Part-1
1.    Constitution as the fundamental law: (1) This Constitution is the funda-
      mental law of Nepal.
\uf075     Amended by the First Amendment.
                                        12
www.lawcommission.gov.np
      (2) It shall be the duty of every person to observe this Constitution.
      1.    A numbered list inside.
2.    Sovereignty: The sovereignty \uf075of Nepal is vested in the people.
"""


class Source(unittest.TestCase):
    texts = source.articles(TEXT)

    def test_articles(self):
        self.assertEqual(sorted(self.texts), [1, 2])
        self.assertIn("funda-mental law of Nepal. (2) It shall", self.texts[1][1])

    def test_quotes(self):
        q = lambda article, quote: {"n": 7, "source": {"doc": "constitution", "article": article, "quote": quote}}
        self.assertEqual(source.problems([q(1, "law of Nepal. (2) It shall be the duty"), q(2, "The sovereignty of Nepal")], self.texts), [])
        self.assertEqual(len(source.problems([q(2, "It shall be the duty"), q(1, ""), q(9, "x")], self.texts)), 3)
        self.assertEqual(source.problems([{"n": 8, "source": {"doc": "survey"}}, {"n": 9}], self.texts), [])


class Syllabi(unittest.TestCase):
    exam = {"syllabus": {"pscCourse": 670, "pdf": "https://psc.gov.np/new.pdf", "sha256": "a"}}

    def test_changes(self):
        course = lambda url: {"files": [{"location": url}]}
        self.assertEqual(syllabi.changes(self.exam, "a", course("https://psc.gov.np/new.pdf")), [])
        self.assertEqual(len(syllabi.changes(self.exam, "b", course("https://psc.gov.np/other.pdf"))), 2)
        self.assertEqual(len(syllabi.changes(self.exam, "a", None)), 1)

    def test_listing(self):
        page = {"last_page": 2, "data": []}
        self.assertEqual(syllabi.listing({"status": 1, "courses": page}), page)


class Reviewed(unittest.TestCase):
    """A repository with a merge, a squash, a direct push and a bad merge."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.home = os.getcwd()
        os.chdir(self.tmp.name)
        self.git("init", "-q", "-b", "main")
        self.pulls = {}
        self.down = False

    def tearDown(self):
        os.chdir(self.home)
        self.tmp.cleanup()

    def git(self, *args):
        env = {**os.environ, "GIT_CONFIG_GLOBAL": "/dev/null", "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t"}
        return subprocess.run(["git", *args], capture_output=True, text=True, check=True, env=env).stdout.strip()

    def commit(self, name, text="[]"):
        Path(name).parent.mkdir(parents=True, exist_ok=True)
        Path(name).write_text(text)
        self.git("add", "-A")
        self.git("commit", "-qm", name)
        return self.git("rev-parse", "HEAD")

    def merge(self, name, text="[]", conclusion="success"):
        self.git("checkout", "-qb", "work")
        head = self.commit(name, text)
        self.git("checkout", "-q", "main")
        self.git("merge", "-q", "--no-ff", "-m", "merge", "work")
        self.git("branch", "-qD", "work")
        sha = self.git("rev-parse", "HEAD")
        self.pulls[sha] = (head, conclusion)
        return sha

    def ask(self, path):
        if self.down:
            raise OSError("503")
        sha = path.split("/")[2]
        if path.endswith("/pulls"):
            return [{"merged_at": "x", "merge_commit_sha": s, "base": {"ref": "main"}, "head": {"sha": h}} for s, (h, _) in self.pulls.items() if sha in (s, h)]
        return {"check_runs": [{"conclusion": c, "app": {"slug": "github-actions"}} for h, c in self.pulls.values() if h == sha]}

    def published(self, check=lambda: True):
        sha = reviewed.main(self.ask, check)
        return sha, sorted(p.name for p in Path(reviewed.QUESTIONS).iterdir())

    def test_reviewed(self):
        q = reviewed.QUESTIONS
        self.commit("README")
        self.assertEqual(self.published(), (None, []))
        merged = self.merge(f"{q}/a.json")
        self.assertEqual(self.published(), (merged, ["a.json"]))
        self.commit("src/code.ts")
        self.assertEqual(self.published(), (merged, ["a.json"]))
        # A direct push is left out, until the next reviewed merge.
        self.commit(f"{q}/direct.json")
        self.assertEqual(self.published(), (merged, ["a.json"]))
        self.git("checkout", "-q", "--", ".")
        self.git("clean", "-fdq")
        self.merge(f"{q}/failed.json", conclusion="failure")
        self.assertEqual(self.published(), (merged, ["a.json"]))
        self.git("checkout", "-q", "--", ".")
        self.git("clean", "-fdq")
        # A squash is one commit on main, named by its pull request.
        squash = self.commit(f"{q}/b.json")
        self.pulls[squash] = ("f" * 40, "success")
        self.assertEqual(self.published(), (squash, ["a.json", "b.json", "direct.json", "failed.json"]))
        # Questions that no longer pass fall back to the last that do.
        self.git("checkout", "-q", "--", ".")
        self.assertEqual(self.published(check=lambda: not Path(q, "b.json").exists()), (merged, ["a.json"]))

    def test_api_down(self):
        """The build goes on, with what an earlier run found reviewed."""
        q = reviewed.QUESTIONS
        self.commit("README")
        merged = self.merge(f"{q}/a.json")
        self.down = True
        self.assertEqual(self.published(), (None, []))
        self.git("checkout", "-q", "--", ".")
        self.down = False
        self.assertEqual(self.published(), (merged, ["a.json"]))
        self.merge(f"{q}/b.json")
        self.down = True
        self.assertEqual(self.published(), (merged, ["a.json"]))
        # So does an answer of another shape.
        self.git("checkout", "-q", "--", ".")
        self.assertEqual(reviewed.main(lambda path: {"message": "x"}, lambda: True), merged)

    def test_head_pushed_to_main(self):
        """A pull request's own commit, pushed straight to main, is not its merge."""
        self.commit("README")
        head = self.commit(f"{reviewed.QUESTIONS}/a.json")
        self.pulls["e" * 40] = (head, "success")
        self.assertEqual(self.published(), (None, []))


if __name__ == "__main__":
    unittest.main()
