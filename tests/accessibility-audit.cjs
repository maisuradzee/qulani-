const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const AxeBuilder = require("@axe-core/playwright").default;

const BASE_URL = process.env.QULUP_URL || "http://127.0.0.1:4173";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const violations = [];

function controlsIn(dialog) {
  return [...dialog.querySelectorAll(
    'a[href],area[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
  )].filter((el) => el.getClientRects().length > 0 &&
    getComputedStyle(el).visibility !== "hidden" &&
    !el.closest('[aria-hidden="true"]') && !el.closest("[inert]"));
}

async function auditState(page, label) {
  const result = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  console.log("\n=== " + label + " ===");
  console.log("Violations: " + result.violations.length +
    " | passes: " + result.passes.length +
    " | incomplete: " + result.incomplete.length);
  for (const violation of result.violations) {
    const entry = {
      id: violation.id,
      impact: violation.impact,
      description: violation.help,
      affected: violation.nodes.length
    };
    console.log(JSON.stringify(entry));
    for (const node of violation.nodes.slice(0, 8)) {
      console.log("  target=" + JSON.stringify(node.target) +
        " | " + String(node.failureSummary || "").replace(/\s+/g, " ").slice(0, 320));
    }
    violations.push({ state: label, id: violation.id, impact: violation.impact });
  }
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1365, height: 900 },
    reducedMotion: "reduce"
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) => console.error("[browser page error] " + error.message));

  try {
    await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 90000 });
    await page.waitForSelector("main.shell", { state: "visible" });
    await page.waitForTimeout(900);

    const lang = await page.locator("html").getAttribute("lang");
    assert.equal(lang, "ka", "The document must declare Georgian as its language.");
    await auditState(page, "desktop homepage");

    const loginButton = page.getByRole("button", { name: "შესვლა" }).first();
    await loginButton.click();
    await page.waitForSelector("#authModal.open", { state: "visible" });
    await page.waitForFunction(() => {
      const dialog = document.querySelector("#authModal[role='dialog']");
      return dialog && dialog.contains(document.activeElement);
    });
    await auditState(page, "sign-in dialog");

    await page.evaluate(() => {
      window.__qAuditFocusables = (dialog) => [...dialog.querySelectorAll(
        'a[href],area[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
      )].filter((el) => el.getClientRects().length > 0 &&
        getComputedStyle(el).visibility !== "hidden" &&
        !el.closest('[aria-hidden="true"]') && !el.closest("[inert]"));
      const dialog = document.querySelector("#authModal[role='dialog']");
      const items = window.__qAuditFocusables(dialog);
      if (items.length < 2) throw new Error("Sign-in dialog needs at least two keyboard controls.");
      items[items.length - 1].focus();
    });
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => {
      const dialog = document.querySelector("#authModal[role='dialog']");
      return document.activeElement === window.__qAuditFocusables(dialog)[0];
    }), true, "Tab must wrap from the last control to the first within the dialog.");

    await page.evaluate(() => window.__qAuditFocusables(document.querySelector("#authModal"))[0].focus());
    await page.keyboard.press("Shift+Tab");
    assert.equal(await page.evaluate(() => {
      const items = window.__qAuditFocusables(document.querySelector("#authModal"));
      return document.activeElement === items[items.length - 1];
    }), true, "Shift+Tab must wrap from the first control to the last within the dialog.");

    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("#authModal").classList.contains("open"));
    await page.waitForFunction(() => document.activeElement?.textContent?.includes("შესვლა"));
    assert.equal(await loginButton.evaluate((el) => el === document.activeElement), true,
      "Closing a dialog must return focus to the opening control.");

    await page.evaluate(() => window.q22OpenSearch());
    await page.waitForFunction(() => {
      const dialog = document.querySelector("#q22SearchOverlay[role='dialog']");
      return dialog && dialog.classList.contains("is-open") &&
        dialog.contains(document.activeElement);
    });
    await page.waitForFunction(() => document.activeElement?.id === "q22SearchInput");
    await auditState(page, "quick search dialog");

    await page.keyboard.press("Escape");
    await page.waitForFunction(() =>
      !document.querySelector("#q22SearchOverlay").classList.contains("is-open")
    );

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    await auditState(page, "mobile homepage");

    console.log("\nWCAG 2.2 AA audit summary: " + violations.length + " violation group(s).");
    if (violations.length) {
      console.error(JSON.stringify(violations, null, 2));
      process.exitCode = 1;
    } else {
      console.log("PASS — no axe-core WCAG A/AA violations detected in the tested states.");
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
