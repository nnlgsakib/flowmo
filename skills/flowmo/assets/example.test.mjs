// Example task test for flowmo's task.mjs. Copy to flowmo/tests/T02-hero.test.mjs and adapt.
// Run: node <skill dir>/scripts/task.mjs http://localhost:3000 flowmo/tests/T02-hero.test.mjs
// The runner also applies the gates: no errors, no failed requests, no overflow, no duplicate ids, no axe violations.

export const task = "T02 Hero: headline, two actions, scene beside the text";
export const sizes = ["360x800", "390x844", "844x390", "1440x900", "3440x1440"];
export const path = "/";
// export const gates = { small: true };   // also fail on touch targets under 24 px

export default async ({ page, size, assert, text, visible, center, shot, ready }) => {
  // Content
  assert.equal(await text("h1"), "Payments that settle in two seconds.");
  const primary = page.getByRole("link", { name: "Open the wallet" });
  assert.equal(await primary.getAttribute("href"), "https://wallet.example.com/");

  // Behaviour: the secondary action scrolls to the explanation
  await page.getByRole("link", { name: "See how it works" }).click();
  await page.waitForTimeout(800);
  assert.ok(await page.evaluate(() => { const r = document.querySelector("#how").getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), "#how is on screen after the click");
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));

  // State: the scene starts, or the flat fallback is shown
  await ready();

  // Layout: the headline never overlaps the scene's slot
  const h1 = await page.locator("h1").boundingBox(), scene = await page.locator('[data-slot="hero"]').boundingBox();
  const overlap = h1 && scene && h1.x < scene.x + scene.width && scene.x < h1.x + h1.width && h1.y < scene.y + scene.height && scene.y < h1.y + h1.height;
  assert.ok(!overlap, `h1 overlaps the hero scene at ${size.name}`);
  assert.ok(h1.y + h1.height <= size.height, "headline is visible without scrolling");

  // Keyboard: the first Tab reaches the skip link
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), "Skip to content");

  await shot("hero"); // saved for the look step; the runner also saves a final screenshot
};
