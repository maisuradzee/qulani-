from __future__ import annotations

import hashlib
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from patch_qulup_k1_submission_state_race import (  # noqa: E402
    PATCH_BLOCK,
    QUERY_LINE,
    PatchError,
    apply_patch,
    verify_source_hash,
)


def fixture() -> str:
    return "\n".join([
        "async function qLoadMyBusinessSubmissions(){}",
        "function qOpenBusinessSubmission(campaignId){}",
        "const submit = 'q-business-task-submit qOpenBusinessSubmission(campaignId)';",
        "async function qLoadBusinessCampaigns(force=false){",
        "  try{",
        QUERY_LINE,
        "  }",
        "}",
    ])


class K1SubmissionStateRacePatchTests(unittest.TestCase):
    def test_awaits_submission_state_before_campaign_query(self):
        patched = apply_patch(fixture())
        self.assertIn(PATCH_BLOCK, patched)
        self.assertLess(patched.index("await qLoadMyBusinessSubmissions()"), patched.index(QUERY_LINE))
        self.assertIn("qOpenBusinessSubmission", patched)
        self.assertIn("q-business-task-submit", patched)

    def test_refuses_second_application(self):
        with self.assertRaisesRegex(PatchError, "already present"):
            apply_patch(apply_patch(fixture()))

    def test_refuses_missing_query_anchor(self):
        with self.assertRaisesRegex(PatchError, "query anchor"):
            apply_patch(fixture().replace(QUERY_LINE, "const rows = []"))

    def test_refuses_missing_submission_loader(self):
        with self.assertRaisesRegex(PatchError, "contract is incomplete"):
            apply_patch(fixture().replace("async function qLoadMyBusinessSubmissions(){}", ""))

    def test_source_hash_gate(self):
        data = b"candidate-v3-fixture"
        expected = hashlib.sha256(data).hexdigest()
        self.assertEqual(verify_source_hash(data, expected), expected)
        with self.assertRaisesRegex(PatchError, "SHA-256 mismatch"):
            verify_source_hash(b"changed", expected)


if __name__ == "__main__":
    unittest.main()
