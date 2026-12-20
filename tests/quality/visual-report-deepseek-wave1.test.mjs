import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { analyzeRun, renderMarkdown, writeReport } from "./visual/report.mjs";

function job(overrides) {
  return {
    id: "job-1",
    suite: "login",
    source: "candidate",
    engine: "chromium",
    language: "fr",
    width: 1280,
    screens: ["home"],
    status: "passed",
    attempts: 1,
    images: ["home.png"],
    results: [],
    history: [{ status: "passed", seconds: 2 }],
    ...overrides,
  };
}

function makeQueue(jobs, extra = {}) {
  return {
    context: {
      mode: "full",
      base: { sha: "abcdef0123456789", source: "main" },
      baselineDir: "/baselines",
      declared: [],
      ...extra.context,
    },
    impact: { skipped: [], full: false, fullReasons: [], ...extra.impact },
    jobs,
  };
}

function tempRun() {
  return mkdtempSync(join(tmpdir(), "visual-report-"));
}

describe("analyzeRun", () => {
  it("collects differences, unreferenced images and counts totals", () => {
    const runDir = tempRun();
    try {
      const queue = makeQueue(
        [
          job({
            id: "j1",
            results: [
              { status: "écart", image: "home.png", changedPixels: 120 },
              { status: "identique", image: "other.png" },
            ],
          }),
          job({
            id: "j2",
            suite: "checkout",
            results: [
              { status: "écart", image: "cart.png", changedPixels: 40 },
              { status: "sans-référence", image: "new.png" },
            ],
            history: [{ status: "passed", seconds: 3 }],
          }),
        ],
        { context: { declared: ["checkout"] } },
      );

      const summary = analyzeRun(queue, runDir);

      expect(summary.totals).toMatchObject({
        jobs: 2,
        passed: 2,
        failed: 0,
        images: 2,
        skippedScreens: 0,
        browserSeconds: 5,
      });
      expect(summary.differences.map((d) => d.image)).toEqual([
        "home.png",
        "cart.png",
      ]);
      expect(summary.differences[0].changedPixels).toBe(120);
      expect(summary.differences[0].expected).toBe("/baselines/login/home.png");
      expect(summary.differences[0].diff).toBe(
        join(runDir, "differences", "login", "home.png"),
      );
      expect(summary.differences[1].declared).toBe(true);
      expect(summary.differences[0].declared).toBe(false);
      expect(summary.unreferenced).toEqual([
        { suite: "checkout", image: "new.png" },
      ]);
      expect(summary.undeclared).toBe(1);
      expect(summary.verdict).toBe("échec");
    } finally {
      rmSync(runDir, { recursive: true, force: true });
    }
  });

  it("reports failed, pending and running jobs and marks run incomplete", () => {
    const runDir = tempRun();
    try {
      mkdirSync(join(runDir, "logs"), { recursive: true });
      writeFileSync(
        join(runDir, "logs", "j-fail.log"),
        "noise\nAssertionError: expected true\nmore noise\n",
      );
      const queue = makeQueue([
        job({
          id: "j-fail",
          status: "failed",
          attempts: 2,
          results: [{ status: "sans-référence", image: "x.png" }],
          history: [
            { status: "failed", classification: "timeout", seconds: 1 },
            { status: "passed", seconds: 1 },
            { status: "failed", classification: "assertion" },
          ],
        }),
        job({ id: "j-pending", status: "pending", history: [] }),
        job({ id: "j-running", status: "running", history: [] }),
      ]);

      const summary = analyzeRun(queue, runDir);

      expect(summary.verdict).toBe("incomplet");
      expect(summary.totals.failed).toBe(1);
      expect(summary.totals.pending).toBe(2);
      expect(summary.totals.skipped).toBe(0);
      expect(summary.failures).toHaveLength(1);
      const failure = summary.failures[0];
      expect(failure.job).toBe("j-fail");
      expect(failure.classification).toBe("assertion");
      expect(failure.attempts).toBe(2);
      expect(failure.error).toContain("AssertionError");
      expect(failure.log).toBe(join(runDir, "logs", "j-fail.log"));
      expect(failure.retry).toContain("--suite login");
      expect(failure.retry).toContain("--screen home");
      expect(failure.retry).toContain("--engine chromium");
      expect(failure.retry).toContain("--lang fr");
      expect(failure.retry).toContain("--width 1280");
      expect(summary.unreferenced).toEqual([
        { suite: "login", image: "x.png" },
      ]);
    } finally {
      rmSync(runDir, { recursive: true, force: true });
    }
  });

  it("classifies flaky jobs that passed after a failure", () => {
    const runDir = tempRun();
    try {
      const queue = makeQueue([
        job({
          status: "passed",
          history: [
            { status: "failed", classification: "timeout", seconds: 1 },
            { status: "passed", seconds: 2 },
            { status: "failed", classification: "closed" },
          ],
        }),
      ]);

      const summary = analyzeRun(queue, runDir);

      expect(summary.flaky).toEqual([
        { job: "job-1", classifications: ["timeout", "closed"] },
      ]);
      expect(summary.verdict).toBe("réussi");
    } finally {
      rmSync(runDir, { recursive: true, force: true });
    }
  });

  it("fails gracefully with no jobs and empty context", () => {
    const runDir = tempRun();
    try {
      const queue = makeQueue([], {
        context: { declared: undefined, baselineDir: "/b" },
      });
      delete queue.context.declared;

      const summary = analyzeRun(queue, runDir);

      expect(summary.totals.jobs).toBe(0);
      expect(summary.declared).toEqual([]);
      expect(summary.verdict).toBe("réussi");
      expect(summary.differences).toEqual([]);
      expect(summary.failures).toEqual([]);
    } finally {
      rmSync(runDir, { recursive: true, force: true });
    }
  });
});

describe("renderMarkdown", () => {
  it("renders a complete successful report and returns nothing-to-do guidance", () => {
    const runDir = tempRun();
    try {
      const queue = makeQueue([job()], {
        impact: {
          skipped: ["home"],
          full: true,
          fullReasons: ["impact unknown", "config changed"],
        },
      });
      const summary = analyzeRun(queue, runDir);

      const md = renderMarkdown(summary);

      expect(md).toContain("# Validation visuelle — réussi");
      expect(md).toContain("- Mode : complète");
      expect(md).toContain("- Référence : `abcdef012345` (main)");
      expect(md).toContain("aucune");
      expect(md).toContain("1 réussi");
      expect(md).toContain("Captures comparées : 1");
      expect(md).toContain("écrans prouvés inchangés : 1");
      expect(md).toContain(
        "- Version complète : impact unknown ; config changed",
      );
      expect(md).toContain("- Rien à faire : aucun écart non déclaré.");
      expect(md.endsWith("\n")).toBe(true);
    } finally {
      rmSync(runDir, { recursive: true, force: true });
    }
  });

  it("renders differences, failures, flaky and unreferenced sections", () => {
    const runDir = tempRun();
    try {
      mkdirSync(join(runDir, "logs"), { recursive: true });
      writeFileSync(
        join(runDir, "logs", "job-1.log"),
        "TimeoutError: waiting for selector\n",
      );
      const queue = makeQueue([
        job({
          status: "failed",
          results: [
            { status: "écart", image: "home.png", changedPixels: 99 },
            { status: "sans-référence", image: "ghost.png" },
          ],
          history: [
            { status: "failed", classification: "timeout", seconds: 1 },
          ],
        }),
        job({
          id: "job-2",
          status: "passed",
          history: [
            { status: "failed", classification: "timeout", seconds: 1 },
            { status: "passed", seconds: 1 },
          ],
        }),
      ]);
      const summary = analyzeRun(queue, runDir);

      const md = renderMarkdown(summary);

      expect(md).toContain("# Validation visuelle — échec");
      expect(md).toContain("## Écarts de pixels");
      expect(md).toContain("**non déclaré**");
      expect(md).toContain("99 px");
      expect(md).toContain("## Échecs");
      expect(md).toContain("`job-1`");
      expect(md).toContain("TimeoutError: waiting for selector");
      expect(md).toContain("journal : " + join(runDir, "logs", "job-1.log"));
      expect(md).toContain(
        "relancer seul : `pnpm --dir tests/quality run visual diagnose",
      );
      expect(md).toContain("## Instables (réussis après nouvelle tentative)");
      expect(md).toContain("## Sans référence");
      expect(md).toContain("ghost.png");
      expect(md).toContain("Relancer seulement les échecs : `pnpm --dir tests/quality run visual retry`");
    } finally {
      rmSync(runDir, { recursive: true, force: true });
    }
  });

  it("limits differences to 60 lines and suggests resume when incomplete", () => {
    const runDir = tempRun();
    try {
      const results = Array.from({ length: 65 }, (_, index) => ({
        status: "écart",
        image: `img-${index}.png`,
        changedPixels: 1000 - index,
      }));
      const queue = makeQueue([
        job({ results }),
        job({ id: "pending", status: "pending", images: [], history: [] }),
      ]);
      const summary = analyzeRun(queue, runDir);

      const md = renderMarkdown(summary);

      expect(md).toContain("img-0.png");
      expect(md).toContain("img-59.png");
      expect(md).not.toContain("img-60.png");
      expect(md).toContain("… 5 autres (voir summary.json)");
      expect(md).toContain(
        "- Reprendre : `pnpm --dir tests/quality run visual resume`",
      );
    } finally {
      rmSync(runDir, { recursive: true, force: true });
    }
  });

  it("suggests declaring a visual change when only undeclared differences remain", () => {
    const runDir = tempRun();
    try {
      const queue = makeQueue([
        job({
          results: [{ status: "écart", image: "home.png", changedPixels: 5 }],
        }),
      ]);
      const summary = analyzeRun(queue, runDir);

      const md = renderMarkdown(summary);

      expect(md).toContain("Corriger l’écart");
      expect(md).toContain("Visual-change: <suite>");
    } finally {
      rmSync(runDir, { recursive: true, force: true });
    }
  });
});

describe("writeReport", () => {
  it("writes summary.json and summary.md into the run directory", () => {
    const runDir = tempRun();
    try {
      const queue = makeQueue([
        job({
          results: [{ status: "écart", image: "home.png", changedPixels: 10 }],
        }),
      ]);

      const { summary, markdown } = writeReport(queue, runDir);

      expect(existsSync(join(runDir, "summary.json"))).toBe(true);
      expect(existsSync(join(runDir, "summary.md"))).toBe(true);
      const stored = JSON.parse(
        readFileSync(join(runDir, "summary.json"), "utf8"),
      );
      expect(stored).toEqual(summary);
      expect(readFileSync(join(runDir, "summary.md"), "utf8")).toBe(markdown);
      expect(markdown).toContain("# Validation visuelle — échec");
      expect(summary.differences[0]).toMatchObject({
        suite: "login",
        image: "home.png",
        changedPixels: 10,
        declared: false,
      });
    } finally {
      rmSync(runDir, { recursive: true, force: true });
    }
  });

  it("keeps declared differences out of the undeclared count", () => {
    const runDir = tempRun();
    try {
      const queue = makeQueue(
        [
          job({
            results: [
              { status: "écart", image: "home.png", changedPixels: 10 },
            ],
          }),
        ],
        { context: { declared: ["login"] } },
      );

      const { summary, markdown } = writeReport(queue, runDir);

      expect(summary.undeclared).toBe(0);
      expect(summary.verdict).toBe("réussi");
      expect(summary.differences[0].declared).toBe(true);
      expect(markdown).toContain("- Suites déclarées (Visual-change) : login");
      expect(markdown).toContain("déclaré");
      expect(markdown).toContain("- Rien à faire : aucun écart non déclaré.");
    } finally {
      rmSync(runDir, { recursive: true, force: true });
    }
  });
});

describe("remaining observable report branches", () => {
  it("handles missing history classifications, log files and results", () => {
    const runDir = tempRun();
    try {
      mkdirSync(join(runDir, "logs"));
      writeFileSync(
        join(runDir, "logs", "no-error.log"),
        "operation completed\n",
      );
      const queue = makeQueue(
        [
          job({
            id: "missing-log",
            status: "failed",
            history: [],
            results: undefined,
          }),
          job({
            id: "no-error",
            status: "failed",
            history: [{ status: "failed" }],
          }),
          job({
            id: "reference",
            source: "reference",
            images: ["reference.png"],
          }),
        ],
        {
          context: { mode: "short" },
          impact: { full: true, fullReasons: ["new fixture"] },
        },
      );
      const summary = analyzeRun(queue, runDir);
      expect(summary.failures).toHaveLength(2);
      expect(
        summary.failures.map((f) => ({
          error: f.error,
          classification: f.classification,
          missing: f.missing,
        })),
      ).toEqual([
        { error: "", classification: "inconnu", missing: [] },
        { error: "", classification: "inconnu", missing: [] },
      ]);
      expect(summary.totals.images).toBe(2);
      const markdown = renderMarkdown(summary);
      expect(markdown).toContain("courte (écrans impactés)");
      expect(markdown).toContain("Version complète : new fixture");
      expect(markdown).toContain("voir le journal");
    } finally {
      rmSync(runDir, { recursive: true, force: true });
    }
  });
});
