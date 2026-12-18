#!/usr/bin/env python3
"""Read-only STATE.md guard. Use from the project root with trusted CLI inputs."""

import argparse
import os
import re
import subprocess
import sys
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


def git(*args):
    # Do not echo Git's stderr: it can contain a private remote URL.
    result = subprocess.run(
        ["git", *args], capture_output=True, encoding="utf-8", timeout=60,
        env={**os.environ, "GIT_TERMINAL_PROMPT": "0", "GIT_OPTIONAL_LOCKS": "0"},
    )
    require(result.returncode == 0, f"git {args[0]} failed; check the repository, history and access.")
    return result.stdout.rstrip("\n")


def field(text, name):
    values = re.findall(rf"^\*\*{re.escape(name)}:\*\* +(.+)$", text, re.M)
    require(len(values) == 1, f"Expected one {name} field.")
    return values[0].strip()


def quoted(text, name):
    match = re.fullmatch(r"`([^`]+)`", field(text, name))
    require(match, f"Use one backtick-quoted value for {name}.")
    return match[1]


def validate(text, base, session):
    template = Path(__file__).resolve().parents[1] / "STATE.example.md"
    expected = template.read_text(encoding="utf-8").replace("# STATE.example.md", "# STATE.md", 1)
    headings = lambda s: re.findall(r"^#{1,4} .+$", s, re.M)
    require(headings(text) == headings(expected), "Restore the template headings in order.")
    require(not re.search(r"%[A-Z][A-Z0-9_/-]*%", text), "Replace all template placeholders.")
    require(not re.search(r"https?://[^/\s`]+@", text, re.I), "Remove URL credentials from state.")
    require(quoted(text, 'Session Branch') == session, "Wrong session in STATE.md.")
    pin = re.fullmatch(r"`([^`]+)` at `([0-9a-f]{40}|[0-9a-f]{64})`", field(text, 'Base Branch'))
    require(pin and pin[1] == base, "Expected the approved base name and its full starting SHA.")
    git('merge-base', '--is-ancestor', pin[2], 'HEAD')
    require(re.fullmatch('[1-9][0-9]*', field(text, 'Session Number')), "Invalid session number.")
    status = quoted(text, 'Status')
    require(status in {'IN_PROGRESS', 'PENDING_CHECKS', 'FAILED', 'BLOCKED', 'VERIFIED', 'FINAL_REVIEW'},
            "Invalid checkpoint status.")

    todo = text.split('## TODO PROGRESS LIST\n', 1)[1].split('## DETAILS\n', 1)[0]
    parts = re.split(r'^[0-9]+\. \[([ xX])\] +', todo, flags=re.M)
    require(len(parts) > 1, "Missing numbered parts.")
    for parent, body in zip(parts[1::2], parts[2::2]):
        children = re.findall(r'^[ \t]+- \[([ xX])\] +\S', body, re.M)
        require(children, "Each part needs at least one indented step.")
        require((parent.lower() == 'x') == (' ' not in children), "Part and step completion disagree.")
    checks = text.split('### CHECKS\n', 1)[1].split('## PROBLEMS/LIMITS\n', 1)[0]
    green = quoted(text, 'Last Successful Commit')
    if green != 'none':
        require(re.fullmatch('[0-9a-f]{7,64}', green), "Invalid last successful commit.")
        resolved = git('rev-parse', '--verify', green + '^{commit}')
        git('merge-base', '--is-ancestor', pin[2], resolved)
        git('merge-base', '--is-ancestor', resolved, 'HEAD')
        require(any(f'`{green}`' in line and '| PASS |' in line for line in checks.splitlines()),
                "Missing PASS evidence for the last successful commit.")
    if status == 'PENDING_CHECKS':
        require(' ' in parts[1::2] and '| PENDING |' in checks, "Keep untested work open with a pending check.")
    if status in {'VERIFIED', 'FINAL_REVIEW'}:
        require(green != 'none', "No verified checkpoint recorded.")
    if status == 'FINAL_REVIEW':
        require(' ' not in parts[1::2], "There are still open steps.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=['staged', 'verify'])
    parser.add_argument('--base', required=True, help='Approved base branch, not a revision expression')
    parser.add_argument('--session', required=True, help='Approved session branch')
    parser.add_argument('--remote', help='Trusted Git remote name; required for verify')
    args = parser.parse_args()
    require(not git('rev-parse', '--show-prefix'), "Run from the repository root.")
    require(args.session != args.base, "Refusing to use the base as the session.")
    for branch in (args.base, args.session):
        require(git('check-ref-format', '--branch', branch) == branch, "Use a literal branch name.")
    ref = 'refs/heads/' + args.session
    require(git('symbolic-ref', 'HEAD') == ref, "The checked out branch is not the authorized session.")
    require(not git('ls-files', '--unmerged'), "Resolve merge conflicts first.")
    if args.mode == 'staged':
        require(git('diff', '--cached', '--name-only', '--', 'STATE.md') == 'STATE.md',
                "Include the changed root STATE.md in this commit.")
        git('diff', '--cached', '--check')
        git('diff', '--quiet', '--', 'STATE.md')
        text = git('show', ':STATE.md')
    else:
        require(args.remote and args.remote in git('remote').splitlines(), "Supply an approved remote name.")
        require(not git('status', '--porcelain'), "Use a clean checkout to verify and test.")
        text = git('show', 'HEAD:STATE.md')
    validate(text, args.base, args.session)
    if args.mode == 'staged':
        print('Staged state and branch checks passed. Review the staged content before committing.')
        return

    require(quoted(text, 'Remote') == args.remote, 'Remote name differs from the state.')
    # For forks or different fetch/push transports, use the manual identity check.
    url = git('remote', 'get-url', '--all', args.remote)
    push = git('remote', 'get-url', '--push', '--all', args.remote)
    require(url == push == quoted(text, 'Repo'), 'Remote URLs differ. Verify target identity manually.')
    head = git('rev-parse', '--verify', 'HEAD')
    row = git('ls-remote', '--exit-code', '--refs', args.remote, ref)
    require(row == head + '\t' + ref and git('rev-parse', 'HEAD') == head,
            'Remote ref differs from HEAD. Stop and reconcile before testing.')
    print(f'Published SHA verified: {head}. Test results have not been verified by this guard.')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, subprocess.TimeoutExpired) as error:
        print(f'Checkpoint blocked: {error}', file=sys.stderr)
        sys.exit(1)