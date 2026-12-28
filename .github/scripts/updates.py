"""Create the independent updates page data from commits reachable from HEAD."""
import json
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[2]
history = subprocess.check_output(
    ["git", "log", "--no-show-signature", "--format=%H%x00%cI%x00%s", "HEAD"],
    cwd=root, encoding="utf-8", errors="replace"
)
updates = []
for line in history.strip("\n").split("\n"):
    sha, date, subject = line.split("\0", 2)
    updates.append({"sha": sha, "date": date, "subject": subject or sha[:7]})
(root / "_data/updates.json").write_text(
    json.dumps(updates, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
print(f"Collected {len(updates)} commits")
