const { test, expect } = require("playwright/test");

test("game loads and Level 1 controls respond", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`${error.message}\n${error.stack}`));
  await page.goto("http://localhost:8000", { waitUntil: "networkidle" });
  await page.click("#btn-play");
  await page.waitForTimeout(250);
  await page.keyboard.press("KeyR");
  await page.keyboard.press("KeyB");
  await page.keyboard.press("KeyX");
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(180);
  await page.keyboard.up("ArrowRight");
  await expect(page.locator("#hud-bar")).not.toHaveClass(/hidden/);
  expect(errors).toEqual([]);
});

test("main menu, level selection, and instructions are accessible", async ({ page }) => {
  await page.goto("http://localhost:8000", { waitUntil: "networkidle" });
  await expect(page.locator("#overlay-title")).toBeVisible();
  await page.click("#btn-instructions");
  await expect(page.locator("#overlay-instructions")).toBeVisible();
  await page.click("#btn-instructions-close");
  await expect(page.locator("#overlay-instructions")).not.toBeVisible();
  await page.click("#btn-level-1");
  await expect(page.locator("#hud-level")).toHaveText("1");
});

test("Level 1 and Level 2 state APIs are available", async ({ page }) => {
  await page.goto("http://localhost:8000", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    window.DynamoHypsometer.instance.storage.data.unlockedLevel = 2;
  });
  await page.evaluate(() => window.DynamoHypsometer.instance.startRun(1));
  const level1 = await page.evaluate(() => ({
    level: window.DynamoHypsometer.instance.state.levelNumber,
    blocks: window.DynamoHypsometer.instance.polarityBlocks.blocks.length,
    timer: window.DynamoHypsometer.instance.state.levelTimer
  }));
  await page.evaluate(() => window.DynamoHypsometer.instance.startRun(2));
  const level2 = await page.evaluate(() => ({
    level: window.DynamoHypsometer.instance.state.levelNumber,
    blocks: window.DynamoHypsometer.instance.polarityBlocks.blocks.length,
    timer: window.DynamoHypsometer.instance.state.levelTimer
  }));
  expect(level1).toEqual({ level: 1, blocks: 4, timer: 0 });
  expect(level2.level).toBe(2);
  expect(level2.blocks).toBe(8);
  expect(level2.timer).toBeGreaterThan(74);
  expect(level2.timer).toBeLessThanOrEqual(75);
});

test("polarity matching, bridge tracking, and level progression remain consistent", async ({ page }) => {
  await page.goto("http://localhost:8000", { waitUntil: "networkidle" });
  const result = await page.evaluate(() => {
    const game = window.DynamoHypsometer.instance;
    game.startRun(1);
    const blocks = game.polarityBlocks.blocks;
    blocks[0].x = blocks[1].x;
    blocks[0].y = blocks[1].y;
    game.polarityBlocks.update(1 / 60);
    const oppositeBridgeCount = game.polarityBlocks.bridges.length;
    blocks[2].polarity = blocks[3].polarity;
    blocks[2].x = blocks[3].x;
    blocks[2].y = blocks[3].y;
    game.polarityBlocks.update(1 / 60);
    const samePolarityBridgeCount = game.polarityBlocks.bridges.length;
    game.elevationTracker.recordTubeReading(90, 96);
    game.elevationTracker.recordTubeReading(89, 95);
    game.state.score = 100;
    game.state.levelTimer = 0.01;
    return { oppositeBridgeCount, samePolarityBridgeCount };
  });
  expect(result.oppositeBridgeCount).toBe(1);
  expect(result.samePolarityBridgeCount).toBe(1);
});

test("timer failure and instant restart reset the active level", async ({ page }) => {
  await page.goto("http://localhost:8000", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    window.DynamoHypsometer.instance.storage.data.unlockedLevel = 2;
    window.DynamoHypsometer.instance.startRun(2);
  });
  await page.evaluate(() => {
    const game = window.DynamoHypsometer.instance;
    game.state.levelTimer = 0.001;
  });
  await page.waitForTimeout(80);
  const failed = await page.evaluate(() => ({
    mode: window.DynamoHypsometer.instance.state.mode,
    level: window.DynamoHypsometer.instance.state.levelNumber
  }));
  await page.click("#btn-retry");
  const restarted = await page.evaluate(() => ({
    mode: window.DynamoHypsometer.instance.state.mode,
    level: window.DynamoHypsometer.instance.state.levelNumber,
    timer: window.DynamoHypsometer.instance.state.levelTimer,
    blocks: window.DynamoHypsometer.instance.polarityBlocks.blocks.length,
    entities: window.DynamoHypsometer.instance.entities.length
  }));
  expect(failed).toEqual({ mode: "gameover", level: 2 });
  expect(restarted.mode).toBe("playing");
  expect(restarted.level).toBe(2);
  expect(restarted.timer).toBeGreaterThan(74);
  expect(restarted.blocks).toBe(8);
});

test("successful objective completion unlocks Level 2 and restart restores clean state", async ({ page }) => {
  await page.goto("http://localhost:8000", { waitUntil: "networkidle" });
  const result = await page.evaluate(() => {
    const game = window.DynamoHypsometer.instance;
    game.startRun(1);
    game.elevationTracker.requiredBridges = 0;
    game.elevationTracker.requiredTubeReadings = 0;
    game.elevationTracker.completed = true;
    game._completeLevel1();
    const unlocked = game.storage.isLevelUnlocked(2);
    const victory = game.state.mode;
    game.startRun(1);
    return {
      unlocked,
      victory,
      mode: game.state.mode,
      bridges: game.polarityBlocks.bridges.length,
      blocks: game.polarityBlocks.blocks.length,
      score: game.state.score
    };
  });
  expect(result.unlocked).toBe(true);
  expect(result.victory).toBe("victory");
  expect(result.mode).toBe("playing");
  expect(result.bridges).toBe(0);
  expect(result.blocks).toBe(4);
  expect(result.score).toBe(0);
});
