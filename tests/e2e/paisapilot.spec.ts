import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

const SAMPLE_CSV = path.resolve("public/sample-statement.csv");

async function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      // Ignore third-party widget network/embed noise when offline or blocked
      if (text.includes("tradingview") || text.includes("ERR_FAILED") || text.includes("Failed to load resource")) return;
      errors.push(`console.error: ${text}`);
    }
  });
  return errors;
}

test.describe("PaisaPilot E2E (desktop & mobile)", () => {
  test("Landing page redesign, logo, 3-step, Sarvam products, and 360px no horizontal scroll", async ({ page }) => {
    const errors = await trackErrors(page);

    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /See where your money really goes/i })).toBeVisible();
    await expect(page.getByText("Upload, Verify, Ask")).toBeVisible();
    await expect(page.getByText("Five Sarvam products working together")).toBeVisible();
    await expect(page.getByText("Document AI")).toBeVisible();
    await expect(page.getByText("Bulbul v4 Flash")).toBeVisible();
    await expect(page.getByText(/Educational tool, not financial advice/i).filter({ visible: true }).first()).toBeVisible();

    // Custom favicon and social preview endpoints return 200
    const iconRes = await page.request.get("/icon.svg");
    expect(iconRes.status()).toBe(200);
    const ogRes = await page.request.get("/opengraph-image");
    expect(ogRes.status()).toBe(200);

    // Language toggle switches headline
    await page.getByRole("button", { name: "বাংলা" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("টাকা");
    await page.getByRole("button", { name: "हिन्दी" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("पैसा");
    await page.getByRole("button", { name: "EN" }).click();

    // Check 360px no horizontal scroll
    await page.setViewportSize({ width: 360, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test("Sample -> verified stamp, leaks, Money insights, budgets, simulator, report, category edit & delete all", async ({ page }) => {
    const errors = await trackErrors(page);

    // 1. Sample -> verified stamp
    await page.goto("/xray?source=sample", { waitUntil: "networkidle" });
    await expect(page.getByText("Every rupee accounted for")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Worth reviewing")).toBeVisible();
    await expect(page.getByText("Subscriptions")).toBeVisible();

    // 2. Money overview + new insights + budgets + simulator + category edit
    await page.goto("/money", { waitUntil: "networkidle" });
    await expect(page.getByText("Where did my money go")).toBeVisible();
    await expect(page.getByText("Savings rate")).toBeVisible();
    await expect(page.getByText("Average daily spend", { exact: true })).toBeVisible();
    await expect(page.getByText("Month-over-month change")).toBeVisible();
    await expect(page.getByText("Worth checking")).toBeVisible();
    await expect(page.getByText("SMS ALERT CHARGE").first()).toBeVisible();
    await expect(page.getByText("Upcoming bills & subscriptions")).toBeVisible();
    await expect(page.getByText("Month-end balance estimate")).toBeVisible();

    // 3. Monthly budget -> 80% / Over budget warning + persists on reload
    const foodBudget = page.locator("#budget-food");
    await foodBudget.fill("5000");
    await expect(page.getByText("Over budget")).toBeVisible();

    // 4. Simulator maths: 6m default, set first slider to 500 -> Saved in 6 months = ₹3,000
    const firstSlider = page.locator('input[type="range"]').first();
    await firstSlider.fill("500");
    await firstSlider.dispatchEvent("change");
    await expect(page.getByText("₹3,000").first()).toBeVisible();

    // 5. Category edit persists after reload
    const firstCatSelect = page.locator('select[aria-label^="Category for "]').first();
    await Promise.all([
      page.waitForResponse((res) => res.url().includes("/rest/v1/transactions") && res.request().method() === "PATCH"),
      firstCatSelect.selectOption("utilities"),
    ]);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("#budget-food")).toHaveValue("5000");
    await expect(page.locator('select[aria-label^="Category for "]').first()).toHaveValue("utilities");

    // 6. Printable report page
    await page.goto("/money/report", { waitUntil: "networkidle" });
    await expect(page.getByRole("button", { name: /Print \/ Save as PDF/i })).toBeVisible();
    await expect(page.getByText("Top categories (2026-12)")).toBeVisible();

    // 7. Delete all my data clears statement AND localStorage budgets
    await page.goto("/privacy", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Delete all my data" }).click();
    await page.getByRole("button", { name: "Yes, delete everything" }).click();
    await expect(page.getByText("All your documents, transactions, and goals have been deleted.")).toBeVisible();

    await page.goto("/money", { waitUntil: "networkidle" });
    await expect(page.getByText(/Load a statement or try the synthetic sample first/i)).toBeVisible();
    const budgetsAfterDelete = await page.evaluate(() => window.localStorage.getItem("paisapilot_budgets_v1"));
    expect(budgetsAfterDelete).toBeNull();
    expect(errors).toEqual([]);
  });

  test("CSV upload and bad CSV error handling", async ({ page }) => {
    const errors = await trackErrors(page);
    await page.goto("/xray", { waitUntil: "networkidle" });

    // Bad CSV shows friendly error
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: "bad.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("date,description,debit,credit,balance\n31/02/2026,Test,100,,100"),
    });
    await expect(page.getByRole("alert").filter({ hasText: /unreadable date/i })).toBeVisible();

    // Valid sample CSV upload
    await fileInput.setInputFiles(SAMPLE_CSV);
    await expect(page.getByText("Row-by-row balance check")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Every rupee accounted for")).toBeVisible({ timeout: 15_000 });
    expect(errors).toEqual([]);
  });

  test("Every nav route opens cleanly with zero horizontal scroll", async ({ page }) => {
    const errors = await trackErrors(page);
    const routes = [
      "/",
      "/xray",
      "/money",
      "/money/report",
      "/explore/funds",
      "/explore/fd",
      "/explore/ipo",
      "/explore/stocks",
      "/bridge",
      "/ask",
      "/privacy",
    ];
    for (const r of routes) {
      await page.goto(r, {
        waitUntil: r === "/explore/stocks" ? "domcontentloaded" : "networkidle",
      });
      await page.waitForTimeout(300);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Horizontal overflow on ${r}`).toBe(false);
    }

    // Verify Transline IPO issue window & Stocks BSE mappings
    await page.goto("/explore/ipo", { waitUntil: "networkidle" });
    await expect(page.getByText("Open 28 to 30 Dec 2026")).toBeVisible();
    await page.goto("/explore/stocks", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/BSE:TCS/)).toBeVisible();
    await expect(page.getByText(/BSE:INFY/)).toBeVisible();
    await expect(page.getByText(/BSE:RELIANCE/)).toBeVisible();

    expect(errors).toEqual([]);
  });
});
