import { expect, test } from "@playwright/test";

/** Automates README Critère P1 proof: fixture → 1–2 ans → 5–8 vies → migrations/relations. */
test.describe("P1 preuve vies suivables", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(async () => {
      localStorage.clear();
      await new Promise<void>((resolve) => {
        const req = indexedDB.deleteDatabase("back-life");
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
      });
    });
  });

  test("fixture, 2 ans, follow 5–8 vies, migrations ou relations visibles", async ({
    page,
  }) => {
    await page.goto("/");
    // Boot auto-charge la fixture si localStorage vide (voir App.tsx).
    const sideTabs = page.getByRole("tablist", { name: "Panneau latéral" });
    await expect(sideTabs).toBeVisible({ timeout: 15_000 });
    await sideTabs.getByRole("tab", { name: "Vies" }).click();
    const cohort = page.getByRole("complementary", { name: "Cohorte suivable" });
    await expect(cohort).toBeVisible();
    await expect(page.getByText(/Vies actives \(\d+\)/)).toBeVisible();
    await expect(page.getByText(/\+\d+ dans le monde/)).toBeVisible();

    const rows = cohort.locator("li");
    await expect(rows.first()).toBeVisible();
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThanOrEqual(8);
    expect(rowCount).toBeLessThanOrEqual(80);

    await page.getByRole("button", { name: "Step", exact: true }).click();
    await expect(page.getByText(/· an 1 ·/)).toBeVisible();
    await page.getByRole("button", { name: "Step", exact: true }).click();
    await expect(page.getByText(/· an 2 ·/)).toBeVisible();

    await sideTabs.getByRole("tab", { name: "Journal" }).click();
    await page
      .getByRole("toolbar", { name: "Filtrer le journal" })
      .getByRole("button", { name: "Vies", exact: true })
      .click();
    await expect(page.locator(".journal-panel .journal-count")).not.toHaveText("0");

    await sideTabs.getByRole("tab", { name: "Vies" }).click();
    const followCount = Math.min(8, rowCount);
    let sawTies = false;
    let sawMove = false;
    let sawChronicle = false;

    // P0 multi-follow: pin several lives without clearing between.
    for (let i = 0; i < followCount; i += 1) {
      const row = rows.nth(i);
      await row.getByRole("button", { name: "Suivre", exact: true }).click();
      await expect(row.getByRole("button", { name: "Suivi", exact: true })).toBeVisible();
    }
    await expect(cohort.getByText(new RegExp(`Suivis ${followCount}`))).toBeVisible();
    await expect(cohort.locator("svg.relation-graph")).toBeVisible();

    for (let i = 0; i < Math.min(6, followCount); i += 1) {
      const row = rows.nth(i);
      await row.locator(".cohort-item").click();
      const life = page.locator(".life-panel");
      await expect(life).toBeVisible();
      await expect(life.getByText(/itinéraire \d+ étape/)).toBeVisible();

      if ((await life.locator(".life-ties").count()) > 0) sawTies = true;
      if ((await life.getByText("migration").count()) > 0) sawMove = true;
      if ((await life.getByText("fuite").count()) > 0) sawMove = true;
      if ((await life.locator(".life-events .journal-item").count()) > 0) {
        sawChronicle = true;
      }

      await life.getByRole("button", { name: "Fermer" }).click();
      await sideTabs.getByRole("tab", { name: "Vies" }).click();
    }

    expect(
      sawTies || sawMove,
      "au moins une des vies suivies doit montrer relations ou migration/fuite",
    ).toBe(true);
    expect(sawChronicle, "au moins une chronique personnelle non vide").toBe(true);

    const replay = page.getByRole("group", { name: "Replay année" });
    await expect(replay).toBeVisible();
    const yearSlider = replay.getByLabel("Année");
    await yearSlider.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByText(/· an 1 ·/)).toBeVisible();
  });
});
