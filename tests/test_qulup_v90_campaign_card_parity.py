from __future__ import annotations

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from patch_qulup_v90_campaign_card_parity import patch_text  # noqa: E402

FIXTURE = ROOT / "tests/fixtures/qulup_v90_campaign_renderer_before.html"


class CampaignCardParityTests(unittest.TestCase):
    def setUp(self) -> None:
        self.source = FIXTURE.read_text(encoding="utf-8")

    def test_partner_task_and_challenge_share_task_card_structure(self) -> None:
        patched = patch_text(self.source)
        for marker in (
            'class="task-card q-business-campaign-card"',
            'class="task-image"',
            'class="points-badge"',
            'class="task-content"',
            'class="blue-btn q-business-campaign-action"',
        ):
            self.assertIn(marker, patched)
        self.assertIn("c.campaign_type==='challenge'", patched)
        self.assertIn("qOpenBusinessSubmission('${c.id}')", patched)
        self.assertIn("qTrackBusinessCampaignStart('${c.id}')", patched)

    def test_url_allowlist_and_existing_action_callbacks_are_preserved(self) -> None:
        patched = patch_text(self.source)
        self.assertIn("/^https?:\\/\\//i.test(c.target_url)", patched)
        self.assertIn('target="\_blank" rel="noopener noreferrer"', patched)
        self.assertIn("qOpenBusinessSubmission('${c.id}')", patched)

    def test_only_renderer_region_changes(self) -> None:
        patched = patch_text(self.source)
        self.assertTrue(patched.startswith(self.source.split("   const renderCard=c=>{")[0]))
        self.assertIn("if(taskSection&&taskList)", patched)

    def test_missing_renderer_fails_closed(self) -> None:
        with self.assertRaisesRegex(ValueError, "found 0"):
            patch_text("<script>const x=1;</script>")

    def test_duplicate_renderer_fails_closed(self) -> None:
        duplicate = self.source + "\n" + self.source
        with self.assertRaisesRegex(ValueError, "found 2"):
            patch_text(duplicate)


if __name__ == "__main__":
    unittest.main()
