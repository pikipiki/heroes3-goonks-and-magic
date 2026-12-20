import { expect, it } from "vitest";
import config from "./vitest.storybook.config.mjs";

it("requires both browser engines with a headless provider and React deduplication", () => {
  expect(config.resolve.dedupe).toEqual(["react", "react-dom"]);
  expect(config.test.name).toBe("storybook");
  expect(config.test.browser).toMatchObject({
    enabled: true,
    headless: true,
    instances: [{ browser: "chromium" }, { browser: "webkit" }],
  });
  expect(config.test.browser.provider).toBeTruthy();
  expect(config.plugins).toHaveLength(1);
});
