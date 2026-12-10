import { expect, test } from "@playwright/test";

test("landing, a lesson lab, progress, search, and theme", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Understand AI. One concept at a time." })).toBeVisible();

  await page.goto("/learn/fundamentals/neural-networks");
  const what = page.getByTestId("insight-what");
  await expect(what).toBeVisible();
  const before = await what.innerText();
  await page.getByTestId("nn-input-0").fill("1");
  await expect(what).not.toHaveText(before);

  await page.getByTestId("mark-complete").click();
  await page.reload();
  await expect(page.getByTestId("mark-complete")).toHaveAttribute("data-complete", "true");

  await page.getByTestId("command-trigger").click();
  await page.getByPlaceholder("Search lessons").fill("tokenization");
  await page.getByRole("option", { name: /Tokenization/ }).click();
  await expect(page).toHaveURL(/\/learn\/llm\/tokenization/);

  await page.getByTestId("command-trigger").click();
  await page.getByPlaceholder("Search lessons").fill("light theme");
  await page.getByRole("option", { name: "light theme" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});
