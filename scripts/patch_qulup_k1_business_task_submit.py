#!/usr/bin/env python3
"""Create a patched copy of the exact user-designated QULUP K1 HTML.

The owner-supplied HTML is intentionally not stored in this repository.
Run:
    python scripts/patch_qulup_k1_business_task_submit.py INPUT.html OUTPUT.html

This fail-closed patcher accepts only the verified K1 SHA-256, checks exact
renderer/CSS anchors, and never overwrites the source or an existing output.
"""
from __future__ import annotations

import argparse
import hashlib
from pathlib import Path
import sys


EXPECTED_K1_SHA256 = "6a32833892c25cc785e8d290dda751903b451a68cb80da3444beeebeb1d9d419"


class PatchError(ValueError):
    """Raised when the source does not match the reviewed K1 baseline."""


LINK_LINE = """    const link=hasTarget?`<a class="blue-btn q-business-task-link" href="${qEscapeHtml(c.target_url)}" target="_blank" rel="noopener noreferrer" onclick="qTrackBusinessCampaignStart('${safeId}')">დეტალები　➜</a>`:`<button type="button" class="blue-btn" disabled title="კომპანიას დავალების ბმული არ დაუმატებია">ბმული არ არის მითითებული</button>`;"""
RETURN_LINE = """    return `<article class="task-card q-business-task-card" data-qbusiness-campaign="${qEscapeHtml(id)}"><div class="task-image"><img src="${qEscapeHtml(image)}" alt="" loading="lazy"><span class="points-badge ${tier}">${fmt(pts)} ქულა</span></div><div class="task-content"><h3>${qEscapeHtml(c.title)}</h3><p>${qEscapeHtml(c.description||'')}</p>${end}${link}</div></article>`;"""
CSS_BLOCK = """#qBusinessCampaignList .q-business-task-card .q-business-task-link{
  display:flex;
  align-items:center;
  justify-content:center;
  box-sizing:border-box;
  text-align:center;
  text-decoration:none;
}"""
STRAY_TEXT_NODE = """</style>\n\\n\n<style id="qulup-task-submit-visible-fix">"""


def verify_source_hash(source_bytes: bytes, expected: str = EXPECTED_K1_SHA256) -> str:
    actual = hashlib.sha256(source_bytes).hexdigest()
    if actual != expected:
        raise PatchError(f"source SHA-256 mismatch: expected {expected}, got {actual}")
    return actual


def apply_patch(source: str) -> str:
    """Return a patched copy of the exact K1 source or fail without mutation."""
    if "q-business-task-submit" in source:
        raise PatchError("K1 already contains the partner-task submission CTA")
    required = (
        "function qOpenBusinessSubmission(campaignId)",
        "async function qSubmitBusinessCampaign(campaignId)",
        "window.qBusinessCampaignRows=rows;",
        "const taskRows=rows.filter(c=>c.campaign_type==='task');",
        "const challengeRows=rows.filter(c=>c.campaign_type==='challenge');",
        'const submit=`<button type="button" class="q-challenge-business-action"',
    )
    missing = [token for token in required if token not in source]
    if missing:
        raise PatchError("K1 submission contract is incomplete: " + ", ".join(missing))

    if source.count(LINK_LINE) != 1:
        raise PatchError("Expected exactly one partner-task link renderer anchor")
    if source.count(RETURN_LINE) != 1:
        raise PatchError("Expected exactly one partner-task card return anchor")
    if source.count(CSS_BLOCK) != 1:
        raise PatchError("Expected exactly one partner-task parity CSS anchor")
    if source.count(STRAY_TEXT_NODE) != 1:
        raise PatchError("Expected exactly one stray literal backslash-n text node")

    patched = source.replace(
        LINK_LINE,
        LINK_LINE
        + "\n"
        + """    const submit=`<button type="button" class="blue-btn q-business-task-submit" onclick="qOpenBusinessSubmission('${safeId}')">შესრულების გაგზავნა</button>`;"""
        + "\n"
        + """    const actions=`<div class="q-business-task-actions">${link}${submit}</div>`;""",
        1,
    )
    patched = patched.replace(RETURN_LINE, RETURN_LINE.replace("${end}${link}", "${end}${actions}"), 1)
    patched = patched.replace(STRAY_TEXT_NODE, '</style>\n\n<style id="qulup-task-submit-visible-fix">', 1)
    patched = patched.replace(
        CSS_BLOCK,
        CSS_BLOCK
        + """
#qBusinessCampaignList .q-business-task-card .q-business-task-actions{
  display:grid;
  gap:8px;
  margin-top:auto;
  padding-top:10px;
}
#qBusinessCampaignList .q-business-task-card .q-business-task-actions .blue-btn{
  width:100%;
  display:flex;
  align-items:center;
  justify-content:center;
  box-sizing:border-box;
}""",
        1,
    )

    if patched.count("q-business-task-submit") != 1:
        raise PatchError("Post-patch CTA count is not exactly one")
    if "${end}${actions}" not in patched:
        raise PatchError("Post-patch task card does not reference the action group")
    if "qTrackBusinessCampaignStart('${safeId}')" not in patched:
        raise PatchError("Existing business campaign start tracking was not preserved")
    if "qOpenBusinessSubmission('${safeId}')" not in patched:
        raise PatchError("New task CTA does not use the existing submission flow")
    if STRAY_TEXT_NODE in patched:
        raise PatchError("Stray literal backslash-n text node remains")
    return patched


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="owner-supplied QULUP K1 HTML")
    parser.add_argument("output", type=Path, help="new patched candidate path")
    args = parser.parse_args(argv)

    source_path = args.input.resolve()
    output_path = args.output.resolve()
    if source_path == output_path:
        parser.error("input and output must be different paths")
    if output_path.exists():
        parser.error("output already exists; choose a new path")
    try:
        source_bytes = source_path.read_bytes()
        verify_source_hash(source_bytes)
        source = source_bytes.decode("utf-8")
        patched = apply_patch(source)
    except (OSError, UnicodeDecodeError, PatchError) as exc:
        print(f"refused: {exc}", file=sys.stderr)
        return 2

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(patched, encoding="utf-8", newline="")
    print(
        f"patched candidate written: {output_path}; "
        f"source_sha256={EXPECTED_K1_SHA256}; "
        f"output_sha256={hashlib.sha256(patched.encode('utf-8')).hexdigest()}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
