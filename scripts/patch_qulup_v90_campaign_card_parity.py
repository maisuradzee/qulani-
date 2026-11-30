#!/usr/bin/env python3
"""Apply a copy-only QULUP V90 partner campaign card parity patch.

The patch changes presentation markup only. It preserves the existing campaign
queries, status filters, target URL guard, tracking callback, challenge submission
callback, reward values and all balance/ledger behavior.
"""
from __future__ import annotations

import argparse
import hashlib
import re
import textwrap
from pathlib import Path

RENDERER_RE = re.compile(
    r"(?ms)^(?P<indent>[ \t]*)const renderCard=c=>\{.*?^(?P=indent)\};"
    r"(?=\n[ \t]*if\(taskSection&&taskList\)\{)"
)


def _replacement(indent: str) -> str:
    block = '''const renderCard=c=>{
 const image=c.image_url
  ? `<img src="${qEscapeHtml(c.image_url)}" alt="" loading="lazy">`
  : `<div aria-hidden="true" style="width:100%;height:100%;display:grid;place-items:center;background:#eaf1fa;font-size:34px">💼</div>`;
 const typeLabel=c.campaign_type==='challenge'?'ბრენდირებული გამოწვევა':'პარტნიორის დავალება';
 const points=Math.max(0,Number(c.reward_points)||0);
 const badge=points>0?`<span class="points-badge">${fmt(points)} ქულა</span>`:'';
 const reward=points>0?'':(c.prize_description?`<div class="muted" style="margin-top:8px">${qEscapeHtml(c.prize_description)}</div>`:'');
 const end=c.ends_at?`<div class="muted" style="font-size:12px;margin-top:8px">დასრულება: ${qEscapeHtml(new Date(c.ends_at+'T00:00:00').toLocaleDateString('ka-GE'))}</div>`:'';
 const link=c.target_url&&/^https?:\\/\\//i.test(c.target_url)?`<a class="blue-btn q-business-campaign-action" style="display:inline-flex;align-items:center;justify-content:center;text-decoration:none" href="${qEscapeHtml(c.target_url)}" target="_blank" rel="noopener noreferrer" onclick="qTrackBusinessCampaignStart('${c.id}')">დეტალები</a>`:'';
 const submit=c.campaign_type==='challenge'?`<button type="button" class="blue-btn q-business-campaign-action" onclick="qOpenBusinessSubmission('${c.id}')">შესრულების გაგზავნა</button>`:'';
 const actions=(link||submit)?`<div class="q-business-campaign-actions" style="display:grid;grid-template-columns:1fr;gap:8px;margin-top:12px">${link}${submit}</div>`:'';
 return `<article class="task-card q-business-campaign-card" data-qbusiness-campaign="${qEscapeHtml(c.id)}"><div class="task-image">${image}${badge}</div><div class="task-content"><div class="muted" style="font-size:12px;margin-bottom:5px">${typeLabel}</div><h3>${qEscapeHtml(c.title)}</h3><p>${qEscapeHtml(c.description||'')}</p>${reward}${end}${actions}</div></article>`;
};'''
    return textwrap.indent(block, indent)


def patch_text(source: str) -> str:
    matches = list(RENDERER_RE.finditer(source))
    if len(matches) != 1:
        raise ValueError(
            "Expected exactly one QULUP business campaign renderCard block; "
            f"found {len(matches)}. No output was produced."
        )
    patched, count = RENDERER_RE.subn(
        lambda match: _replacement(match.group("indent")), source, count=1
    )
    if count != 1 or patched == source:
        raise ValueError("Renderer replacement did not apply exactly once.")

    required = (
        'class="task-card q-business-campaign-card"',
        'class="task-image"',
        'class="task-content"',
        'class="points-badge"',
        'class="blue-btn q-business-campaign-action"',
        "qTrackBusinessCampaignStart('${c.id}')",
        "qOpenBusinessSubmission('${c.id}')",
        "c.target_url&&/^https?:\\/\\//i.test(c.target_url)",
    )
    missing = [marker for marker in required if marker not in patched]
    if missing:
        raise ValueError(f"Post-patch contract failed: {missing}")
    return patched


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="existing V90 candidate HTML")
    parser.add_argument("output", type=Path, help="new patched copy; source is never overwritten")
    parser.add_argument("--expected-sha256", help="optional exact source digest guard")
    args = parser.parse_args()

    source_bytes = args.source.read_bytes()
    source_sha = hashlib.sha256(source_bytes).hexdigest()
    if args.expected_sha256 and source_sha.lower() != args.expected_sha256.lower():
        raise SystemExit(
            f"Source SHA-256 mismatch: expected {args.expected_sha256}, got {source_sha}; no output written."
        )
    if args.source.resolve() == args.output.resolve():
        raise SystemExit("Output must be a different path; the source is never overwritten.")
    if args.output.exists():
        raise SystemExit(f"Output already exists: {args.output}; choose a new path.")

    patched = patch_text(source_bytes.decode("utf-8"))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(patched, encoding="utf-8")
    output_sha = hashlib.sha256(args.output.read_bytes()).hexdigest()
    print(f"source_sha256={source_sha}")
    print(f"output_sha256={output_sha}")
    print(f"source_bytes={len(source_bytes)} output_bytes={args.output.stat().st_size}")
    print("replaced exactly one partner task/challenge renderer; original source unchanged")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
