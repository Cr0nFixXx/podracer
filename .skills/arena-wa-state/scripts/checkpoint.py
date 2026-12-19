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


def checklist(text):
    """Use stable step IDs rather than guessing the active item from its order."""
    todo = text.split('## TODO PROGRESS LIST\n', 1)[1].split('## DETAILS\n', 1)[0]
    parts = re.split(r'^([1-9][0-9]*)\. \[([ xX])\] +', todo, flags=re.M)
    require(len(parts) > 1 and not parts[0].strip(), 'Missing or malformed numbered parts.')
    seen, steps = set(), {}
    for number, parent, body in zip(parts[1::3], parts[2::3], parts[3::3]):
        require(number not in seen, 'Duplicate part number.')
        seen.add(number)
        children = []
        for line in body.splitlines()[1:]:
            if not line.strip():
                continue
            child = re.fullmatch(r'[ \t]+- \[([ xX])\] +\*?([1-9][0-9]*[A-Z]+): +\S.*', line)
            require(child, 'Expected an indented checkbox with an ID, e.g. 1A: Describe the step.')
            key = child[2]
            require(key not in steps and re.match(r'\d+', key)[0] == number,
                    'Duplicate step ID or step under the wrong part.')
            steps[key] = child[1].lower() == 'x'
            children.append(steps[key])
        require(children, 'Each part needs at least one indented step.')
        require((parent.lower() == 'x') == all(children), 'Part and step completion disagree.')
    return steps


def check_rows(text):
    block = text.split('### CHECKS\n', 1)[1].split('## PROBLEMS/LIMITS\n', 1)[0]
    rows = []
    for line in block.strip().splitlines()[2:]:
        if not line.strip():
            continue
        cells = [c.strip() for c in re.split(r'(?<!\\)\|', line.strip().strip('|'))]
        require(len(cells) == 6 and all(cells), 'Use six non-empty CHECKS columns. Escape literal pipes.')
        _, step, commit, _, result, _ = cells
        require(result in {'PENDING', 'PASS', 'FAIL', 'BLOCKED', 'SKIP'}, 'Unknown check result.')
        require(re.fullmatch(r'`(?:THIS|[a-f0-9]{7,64})`', commit), 'Use a quoted Git ID for each check.')
        require((result == 'PENDING') == (commit == '`THIS`'), 'Pending checks must identify THIS and only THIS.')
        rows.append((step, commit.strip('`'), result))
    return rows


def validate(text, base, session):
    template = Path(__file__).resolve().parents[1] / "STATE.example.md"
    expected = template.read_text(encoding="utf-8").replace("# STATE.example.md", "# STATE.md", 1)
    headings = lambda s: re.findall(r"^#{1,4} .+$", s, re.M)
    require(headings(text) == headings(expected), "Restore the template headings in order.")
    require(not re.search(r"%[A-Z][A-Z0-9_/-]*%", text), "Replace all template placeholders.")
    require(not re.search(r"https?://[^/\s`]+@", text, re.I), "Remove URL credentials from state.")
    for label in ('Goal', 'Scope and exclusions', 'Acceptance criteria', 'Required checks', 'Pull Request'):
        require(field(text, label), f'Missing {label}.')
    repo = quoted(text, 'Repo')
    require('?' not in repo and '#' not in repo, 'Use a repository URL without query parameters or fragments.')
    require(quoted(text, 'Session Branch') == session, "Wrong session in STATE.md.")
    pin = re.fullmatch(r"`([^`]+)` at `([0-9a-f]{40}|[0-9a-f]{64})`", field(text, 'Base Branch'))
    require(pin and pin[1] == base, "Expected the approved base name and its full starting SHA.")
    git('merge-base', '--is-ancestor', pin[2], 'HEAD')
    require(re.fullmatch('[1-9][0-9]*', field(text, 'Session Number')), "Invalid session number.")
    status = quoted(text, 'Status')
    require(status in {'IN_PROGRESS', 'PENDING_CHECKS', 'FAILED', 'BLOCKED', 'VERIFIED', 'FINAL_REVIEW'},
            "Invalid checkpoint status.")

    steps = checklist(text)
    current = field(text, 'Step')
    require(current in steps, 'Step must identify an existing checklist item.')
    checks = check_rows(text)
    commits = text.split('## COMMITS\n', 1)[1].strip()
    require(commits.startswith('- **`THIS`:** ') and commits.count('`THIS`') == 1,
            'Only the newest commit entry may be THIS.')
    green = quoted(text, 'Last Successful Commit')
    if green != 'none':
        require(re.fullmatch('[0-9a-f]{7,64}', green), "Invalid last successful commit.")
        resolved = git('rev-parse', '--verify', green + '^{commit}')
        git('merge-base', '--is-ancestor', pin[2], resolved)
        git('merge-base', '--is-ancestor', resolved, 'HEAD')
        results = [r for _, sha, r in checks if sha == green]
        require('PASS' in results and not {'FAIL', 'BLOCKED'}.intersection(results),
                'Missing or contradictory evidence for the last successful commit.')
    pending = {step for step, _, result in checks if result == 'PENDING'}
    if status == 'PENDING_CHECKS':
        require(not steps[current] and pending == {current}, 'Keep the current step open with its own pending checks.')
    elif status == 'VERIFIED':
        require(steps[current] and not pending and (current, green, 'PASS') in checks,
                'A verified step needs its own PASS evidence and no pending checks.')
    elif status != 'FINAL_REVIEW':
        require(not steps[current] and not pending, 'Keep unfinished steps open and resolve stale pending rows.')
    if status == 'FINAL_REVIEW':
        require(all(steps.values()) and green != 'none', 'Finish and verify every step first.')
        passed = {step for step, _, result in checks if result == 'PASS'}
        require(set(steps) <= passed, 'Every completed step needs a PASS record before final review.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=['staged', 'verify'])
    parser.add_argument('--base', required=True, help='Approved base branch, not a revision expression')
    parser.add_argument('--session', required=True, help='Approved session branch')
    parser.add_argument('--remote', required=True, help='Trusted Git remote name')
    args = parser.parse_args()
    require(not git('rev-parse', '--show-prefix'), "Run from the repository root.")
    require(args.session != args.base, "Refusing to use the base as the session.")
    for branch in (args.base, args.session):
        require(git('check-ref-format', '--branch', branch) == branch, "Use a literal branch name.")
    ref = 'refs/heads/' + args.session
    require(git('symbolic-ref', 'HEAD') == ref, "The checked out branch is not the authorized session.")
    require(not args.remote.startswith('-') and args.remote in git('remote').splitlines(),
            'Supply an approved remote name.')
    require(not git('ls-files', '--unmerged'), "Resolve merge conflicts first.")
    if args.mode == 'staged':
        require(git('diff', '--cached', '--name-only', '--', 'STATE.md') == 'STATE.md',
                "Include the changed root STATE.md in this commit.")
        git('diff', '--cached', '--check')
        git('diff', '--quiet', '--', 'STATE.md')
        text = git('show', ':STATE.md')
    else:
        require(not git('status', '--porcelain'), "Use a clean checkout to verify and test.")
        text = git('show', 'HEAD:STATE.md')
    validate(text, args.base, args.session)
    require(quoted(text, 'Remote') == args.remote, 'Remote name differs from the state.')
    # For forks or different fetch/push transports, use the manual identity check.
    url = git('remote', 'get-url', '--all', args.remote)
    push = git('remote', 'get-url', '--push', '--all', args.remote)
    require(url == push == quoted(text, 'Repo'), 'Remote URLs differ. Verify target identity manually.')
    if args.mode == 'staged':
        if quoted(text, 'Status') == 'VERIFIED':
            require(git('diff', '--cached', '--name-only') == 'STATE.md', 'A verification receipt is state-only.')
        print('Staged state, branch and destination checks passed. Review the staged content before committing.')
        return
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