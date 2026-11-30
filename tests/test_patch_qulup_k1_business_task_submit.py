from __future__ import annotations

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from patch_qulup_k1_business_task_submit import (  # noqa: E402
    PatchError,
    apply_patch,
    verify_source_hash,
)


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


def fixture() -> str:
    return "\n".join(
        [
            "function qOpenBusinessSubmission(campaignId){}",
            "async function qSubmitBusinessCampaign(campaignId){}",
            "window.qBusinessCampaignRows=rows;",
            "const taskRows=rows.filter(c=>c.campaign_type==='task');",
            "const challengeRows=rows.filter(c=>c.campaign_type==='challenge');",
            LINK_LINE,
            RETURN_LINE,
            """const submit=`<button type="button" class="q-challenge-business-action" onclick="qOpenBusinessSubmission('${safeId}')">შესრულების გაგზავნა</button>`;""",
            STRAY_TEXT_NODE,
            CSS_BLOCK,
        ]
    )


class K1BusinessTaskSubmitPatchTests(unittest.TestCase):
    def test_adds_submission_cta_and_preserves_existing_details_tracking(self):
        patched = apply_patch(fixture())
        self.assertIn('class="blue-btn q-business-task-submit"', patched)
        self.assertIn("qOpenBusinessSubmission('${safeId}')", patched)
        self.assertIn("qTrackBusinessCampaignStart('${safeId}')", patched)
        self.assertIn("${end}${actions}", patched)
        self.assertIn(".q-business-task-actions", patched)
        self.assertNotIn(STRAY_TEXT_NODE, patched)
        self.assertNotIn("\\\\n", patched)
        self.assertEqual(patched.count("q-business-task-submit"), 1)

    def test_existing_business_challenge_submission_remains_unchanged(self):
        patched = apply_patch(fixture())
        self.assertIn('class="q-challenge-business-action"', patched)
        self.assertEqual(patched.count("qOpenBusinessSubmission('${safeId}')"), 2)

    def test_refuses_second_application(self):
        with self.assertRaisesRegex(PatchError, "already contains"):
            apply_patch(apply_patch(fixture()))

    def test_refuses_missing_submission_contract(self):
        source = fixture().replace("async function qSubmitBusinessCampaign(campaignId){}", "")
        with self.assertRaisesRegex(PatchError, "submission contract"):
            apply_patch(source)

    def test_refuses_ambiguous_renderer_anchor(self):
        source = fixture() + "\n" + LINK_LINE
        with self.assertRaisesRegex(PatchError, "exactly one partner-task link"):
            apply_patch(source)

    def test_refuses_missing_css_anchor(self):
        source = fixture().replace(CSS_BLOCK, "")
        with self.assertRaisesRegex(PatchError, "CSS anchor"):
            apply_patch(source)

    def test_refuses_missing_stray_text_anchor(self):
        source = fixture().replace(STRAY_TEXT_NODE, "")
        with self.assertRaisesRegex(PatchError, "stray literal"):
            apply_patch(source)

    def test_source_hash_gate_accepts_only_the_expected_bytes(self):
        self.assertEqual(verify_source_hash(b"baseline", __import__("hashlib").sha256(b"baseline").hexdigest()), __import__("hashlib").sha256(b"baseline").hexdigest())
        with self.assertRaisesRegex(PatchError, "SHA-256 mismatch"):
            verify_source_hash(b"changed", "baseline")


if __name__ == "__main__":
    unittest.main()
