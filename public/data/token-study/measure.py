# /// script
# requires-python = ">=3.10"
# dependencies = ["tiktoken==0.14.0"]
# ///
"""Use 'uv run measure.py' with the 2026-12-18 summaries.json in the same folder.

Source: AI 纪年 / Munin (CC BY 4.0), summary fields in document order.
Frozen edition: https://github.com/Wang-Shuo/munin/tree/79d13e0e47910734ce526b53d1de8f125c043cf1/src/data
https://aimunin.com/data/events.json and https://aimunin.com/en/data/events.json
Only public tokenizer definitions are fetched. No text is sent to a model.
"""
import csv
import json
from pathlib import Path

import tiktoken

root = Path(__file__).resolve().parent
rows = json.loads((root / "summaries.json").read_text(encoding="utf-8"))
assert len(rows) == len({r["id"] for r in rows}) == 322 and rows[0]["id"] == 1
models = ["gpt-4-turbo", "gpt-4o"]
encoders = [tiktoken.encoding_for_model(model) for model in models]
rates = [10, 5]  # USD per million uncached input tokens at launch
study = {"size": len(rows), "rates": rates, "encodings": [e.name for e in encoders]}


def count(text):
    return [len(e.encode_ordinary(text)) for e in encoders]


def segments(text, encoder):
    # A UTF-8 character can span multiple tokens. Group just those tokens
    # for display, preserving the number of divisions under each glyph.
    pieces, pending, length = [], b"", 0
    for token in encoder.encode_ordinary(text):
        pending += encoder.decode_single_token_bytes(token)
        length += 1
        try:
            piece = pending.decode("utf-8")
        except UnicodeDecodeError:
            continue
        pieces.append({"text": piece, "n": length})
        pending, length = b"", 0
    assert not pending and "".join(p["text"] for p in pieces) == text
    return pieces


with (root / "per-event.csv").open("w", encoding="utf-8-sig", newline="") as f:
    writer = csv.writer(f, lineterminator="\n")
    writer.writerow(["event_id", "language", *study["encodings"], "change_in_tokens"])
    for lang in ["zh", "en"]:
        totals = count("\n".join(r[lang] for r in rows))
        prices = [total * rate / 1e6 for total, rate in zip(totals, rates)]
        print(lang, totals, prices, f"saved {1 - prices[1] / prices[0]:.4%}")
        fewer, more = 0, 0
        for r in rows:
            old, new = count(r[lang])
            writer.writerow([r["id"], lang, old, new, new - old])
            fewer += new < old
            more += new > old
        study[lang] = {
            "totals": totals,
            "fewer": fewer,
            "more": more,
            "example": [segments(rows[0][lang], e) for e in encoders],
        }

# The site stores this generated file in src/lib/pairs/.
(root / "token-study.json").write_text(json.dumps(study, ensure_ascii=False) + "\n", encoding="utf-8")
