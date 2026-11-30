#!/usr/bin/env python3
"""Apply the submission-state race guard to the reviewed QULUP K1 candidate v3.

The original K1 file and candidate HTML are not stored in this repository.
Run:
    python scripts/patch_qulup_k1_submission_state_race.py INPUT_v3.html OUTPUT_v4.html

This fail-closed patcher accepts only the reviewed v3 SHA-256 and never
overwrites the source or an existing output.
"""
from __future__ import annotations

import argparse
import hashlib
from pathlib import Path
import sys


EXPECTED_V3_SHA256 = "1f713cf032cefb5269455efa0d9f417231222322e89301a71b8e5cca16f95acd"
QUERY_LINE = "   const {data,error}=await qClient.from('qulup_business_campaigns')"
PATCH_BLOCK = (
    "   // Load current-user submission state before rendering campaign CTAs.\n"
    "   // This prevents a page-load race from bypassing the existing duplicate guard.\n"
    "   if(qUser) await qLoadMyBusinessSubmissions();\n"
)


class PatchError(ValueError):
    """Raised when the candidate does not match the reviewed v3 contract."""


def verify_source_hash(source_bytes: bytes, expected: str = EXPECTED_V3_SHA256) -> str:
    actual = hashlib.sha256(source_bytes).hexdigest()
    if actual != expected:
        raise PatchError(f"source SHA-256 mismatch: expected {expected}, got {actual}")
    return actual


def apply_patch(source: str) -> str:
    if PATCH_BLOCK in source:
        raise PatchError("submission-state race guard is already present")
    required = (
        "async function qLoadBusinessCampaigns(force=false)",
        "async function qLoadMyBusinessSubmissions()",
        "function qOpenBusinessSubmission(campaignId)",
        "class=\"blue-btn q-business-task-submit\"",
        "qOpenBusinessSubmission('${safeId}')",
    )
    missing = [token for token in required if token not in source]
    if missing:
        raise PatchError("candidate v3 contract is incomplete: " + ", ".join(missing))
    if source.count(QUERY_LINE) != 1:
        raise PatchError("expected exactly one business-campaign query anchor")
    patched = source.replace(QUERY_LINE, PATCH_BLOCK + QUERY_LINE, 1)
    loader = patched[patched.index("async function qLoadBusinessCampaigns(force=false)"):]
    if "await qLoadMyBusinessSubmissions()" not in loader:
        raise PatchError("campaign loader does not await submission state")
    if loader.index("await qLoadMyBusinessSubmissions()") > loader.index(QUERY_LINE):
        raise PatchError("submission state is loaded after the campaign query")
    if "qOpenBusinessSubmission('${safeId}')" not in patched:
        raise PatchError("existing partner-task submit CTA was not preserved")
    return patched


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="reviewed candidate v3 HTML")
    parser.add_argument("output", type=Path, help="new candidate v4 path")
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
        f"candidate v4 written: {output_path}; "
        f"source_sha256={EXPECTED_V3_SHA256}; "
        f"output_sha256={hashlib.sha256(patched.encode('utf-8')).hexdigest()}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
