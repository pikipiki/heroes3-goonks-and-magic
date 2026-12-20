import { Linter } from "eslint";
import { expect, it } from "vitest";
import noSetTimeout from "./no-set-timeout.mjs";
import noUseEffect from "./no-use-effect.mjs";

const ruleId = "probe/forbidden";
const violations = (rule, source) =>
  new Linter()
    .verify(source, [
      {
        languageOptions: { ecmaVersion: "latest", sourceType: "module" },
        plugins: { probe: { rules: { forbidden: rule } } },
        rules: { [ruleId]: "error" },
      },
    ])
    .map(({ ruleId, message }) => ({ ruleId, message }));

it("native timer export rejects a manual timer but allows an observable completion", () => {
  expect(violations(noSetTimeout, "setTimeout(notify, 10)")).toEqual([
    {
      ruleId,
      message:
        "Use a completion event or explicitly model the waiting state instead of setTimeout.",
    },
  ]);
  expect(violations(noSetTimeout, "await completion; notify()")).toEqual([]);
});

it("React effect export rejects the disallowed identifier without blocking unrelated work", () => {
  expect(violations(noUseEffect, 'import { useEffect } from "react";')).toEqual(
    [
      {
        ruleId,
        message:
          "Use event handlers, derived state, or an external store instead of useEffect.",
      },
    ],
  );
  expect(violations(noUseEffect, "const derived = state.value;")).toEqual([]);
});
