#!/usr/bin/env python3
"""Exercise the method against temporary local repositories, never a live remote."""

import os
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SKILL = Path(__file__).resolve().parents[1]
BASE, SESSION = 'release/one', 'release/one_agent-01'


class CheckpointTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix='state rehearsal ')
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.repo = self.root / 'work'
        self.repo.mkdir()
        self.remote = (self.root / 'remote.git').as_posix()
        self.env = {k: v for k, v in os.environ.items() if not k.startswith('GIT_')}
        self.env.update(GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM='1',
                        GIT_ALLOW_PROTOCOL='file', GIT_TERMINAL_PROMPT='0',
                        GIT_AUTHOR_NAME='Local test', GIT_AUTHOR_EMAIL='test@example.invalid',
                        GIT_COMMITTER_NAME='Local test', GIT_COMMITTER_EMAIL='test@example.invalid')
        self.git('init', '--bare', self.remote)
        self.git('init', '-b', BASE)
        self.git('remote', 'add', 'origin', self.remote)
        self.git('commit', '--allow-empty', '-m', 'base')
        self.base = self.git('rev-parse', 'HEAD')
        self.git('push', 'origin', BASE)
        self.git('switch', '-c', SESSION)

    def invoke(self, *args, success=True):
        run = subprocess.run(args, cwd=self.repo, env=self.env, capture_output=True,
                             encoding='utf-8', timeout=30)
        self.assertEqual(run.returncode == 0, success, f'{args}: {run.stdout} {run.stderr}')
        return run.stdout.strip()

    def git(self, *args):
        return self.invoke('git', *args)

    def guard(self, mode, success=True, branch=SESSION):
        return self.invoke(sys.executable, '-B', str(SKILL / 'scripts' / 'checkpoint.py'),
                           mode, '--base', BASE, '--session', branch, '--remote', 'origin',
                           success=success)

    def template(self):
        text = (SKILL / 'STATE.example.md').read_text(encoding='utf-8')
        text = text.replace('# STATE.example.md', '# STATE.md', 1)
        fields = {'REPO_URL': self.remote, 'GIVEN-BASE': BASE, 'BASE_SHA': self.base,
                  'LLMNAME/ID': 'agent-01', 'REMOTE': 'origin', 'UTC_TIME': '2026-01-01 00:00',
                  'STEP_ONE_A': 'Write a value', 'CHECK': 'Check the file', 'CHANGED_PATH': 'value'}
        return re.sub(r'%([A-Z][A-Z0-9_/-]*)%', lambda m: fields.get(m[1], 'Example'), text)

    def stage(self, text):
        (self.repo / 'STATE.md').write_text(text, encoding='utf-8')
        self.git('add', '--', 'STATE.md')

    def publish(self, message):
        self.guard('staged')
        self.git('commit', '-m', message)
        self.git('push', 'origin', 'HEAD:refs/heads/' + SESSION)
        self.guard('verify')
        return self.git('rev-parse', 'HEAD')

    def test_failure_recovery_fix_and_receipt(self):
        state = self.template()
        probe = "from pathlib import Path; raise SystemExit(Path('value').read_text() != 'ok')"
        (self.repo / 'value').write_text('wrong', encoding='utf-8')
        self.git('add', '--', 'value')
        self.stage(state)
        failed = self.publish('1A: implementation')
        self.invoke(sys.executable, '-c', probe, success=False)

        # Simulate a reset with a brand-new checkout. Never depend on the first copy.
        resumed = self.root / 'resumed'
        self.git('clone', '--branch', SESSION, self.remote, str(resumed))
        self.repo = resumed
        self.guard('verify')
        self.assertEqual(self.git('log', '-1', '--format=%H', '--', 'STATE.md'), failed)
        self.invoke(sys.executable, '-c', probe, success=False)
        state = self.git('show', 'HEAD:STATE.md').replace('**Session Number:** 1', '**Session Number:** 2')
        state = state.replace('`THIS`', f'`{failed}`').replace('| PENDING | Run after remote SHA verification.', '| FAIL | Wrong value.')
        state = state.replace('| 2026-', '| 2026-01-01 00:01 | 1A | `THIS` | Check the file | PENDING | Retry. |\n| 2026-', 1)
        state = state.replace('## COMMITS\n', '## COMMITS\n\n- **`THIS`:** 1A fix: correct the value.\n')
        (self.repo / 'value').write_text('ok', encoding='utf-8')
        self.git('add', '--', 'value')
        self.stage(state)
        good = self.publish('1A fix: correct the value')
        self.invoke(sys.executable, '-c', probe)
        self.assertEqual(self.git('rev-parse', 'HEAD^'), failed)

        state = state.replace('`THIS`', f'`{good}`').replace('`none`', f'`{good}`', 1)
        state = state.replace('| PENDING | Retry.', '| PASS | Value is ok.').replace('`PENDING_CHECKS`', '`VERIFIED`')
        state = state.replace('- [ ] *1A:', '- [x] *1A:').replace('- None verified yet.', '- 1A: value verified.')
        state = state.replace('## COMMITS\n', '## COMMITS\n\n- **`THIS`:** 1A receipt.\n')
        self.stage(state)
        self.publish('1A receipt')
        self.assertEqual(self.git('diff', '--name-only', good, 'HEAD'), 'STATE.md')
        self.assertEqual(self.git('rev-parse', 'origin/' + BASE), self.base)
        self.assertIn('| FAIL |', self.git('show', 'HEAD:STATE.md'))

        # An earlier success must not allow the remaining steps to be skipped.
        receipt = self.git('rev-parse', 'HEAD')
        summary = state.replace('`THIS`', f'`{receipt}`').replace('`VERIFIED`', '`FINAL_REVIEW`')
        summary = summary.replace('## COMMITS\n', '## COMMITS\n\n- **`THIS`:** Final documentation.\n')
        self.stage(summary)
        self.guard('staged', False)
        self.stage(summary.replace('[ ]', '[x]'))
        self.guard('staged', False)

        # A project with only one planned step may finish after its receipt.
        summary = summary.split('   - [ ] *1B:', 1)[0].replace('1. [ ]', '1. [x]') + '\n## DETAILS\n' + summary.split('## DETAILS\n', 1)[1]
        self.stage(summary)
        self.publish('Final documentation')
        self.invoke(sys.executable, '-c', probe)

    def test_missing_state_wrong_branch_and_unpublished_head(self):
        self.guard('staged', False)
        self.stage(self.template())
        self.guard('staged', False, BASE)
        self.publish('1A: checkpoint')
        (self.repo / 'unrelated').touch()
        self.guard('verify', False)
        (self.repo / 'unrelated').unlink()
        self.git('commit', '--allow-empty', '-m', 'not published')
        self.guard('verify', False)

    def test_invalid_state_fails_closed(self):
        examples = {
            'credential in URL': self.template().replace(self.remote, 'https://user:secret@example.invalid/r.git'),
            'wrong step': self.template().replace('**Step:** 1A', '**Step:** 2B'),
            'unchecked child': self.template().replace('1. [ ]', '1. [x]'),
            'duplicate child': self.template().replace('*1B:', '*1A:'),
            'unpublished success': self.template().replace('`none`', '`THIS`'),
            'wrong remote': self.template().replace('`origin`', '`other`'),
            'wrong repository': self.template().replace(self.remote, self.remote + '-elsewhere'),
            'stale pending row': self.template().replace('| 1A | `THIS`', '| 1B | `THIS`'),
            'unresolved template': self.template().replace('**Goal:** Example', '**Goal:** %TASK_GOAL%'),
        }
        for name, broken in examples.items():
            with self.subTest(case=name):
                self.stage(broken)
                self.guard('staged', False)


if __name__ == '__main__':
    unittest.main(verbosity=2)