"""Run from either checkout with Python, Node 24, Playwright Chromium and openpyxl."""
import subprocess
import sys
from pathlib import Path

site = Path(__file__).resolve().parents[1]
backend = Path(sys.argv[1]).resolve()
if not (backend / 'worker.mjs').is_file():
    sys.exit('Expected path to V5 cloudflare-d1 directory')
if not __debug__:
    sys.exit('Enable Python assertions')
checks = [
    ['node', str(backend / (name + '.mjs'))]
    for name in ['test', 'test-v4-exams', 'test-rounds', 'test-recovery', 'test-archive']
]
checks += [
    ['node', str(backend / 'check-class6.mjs'), str(backend / 'worker.mjs')],
    ['node', str(backend / 'check-v5-teacher.mjs'), str(site / 'assets/kdm/manager.js')],
]
checks.extend(
    [sys.executable, str(site / 'tests' / ('check-' + name + '.py')), str(site), str(backend)]
    for name in ['library', 'bank', 'scores', 'storage', 'mobile-exam']
)
for i, cmd in enumerate(checks, 1):
    print(f'[{i}/{len(checks)}] {Path(cmd[1]).name}', flush=True)
    subprocess.run(cmd, check=True, cwd=backend)
print(f'PASS {len(checks)} V5 suites')
