# Semantic QA isolated integration

{
  "version": 1,
  "state": "qualified_tests_only",
  "base": "7309a328e7770d71126f3f8b493fdbe76e589de2",
  "run_sha": "9886e664496ba47dc15a33f8ac69f2bfdf30d91a",
  "tests": {
    "tests/quality/git-diff-oracle-qualified.test.mjs": "57fe66a128749584accdc73ef96cd501b7a6569490136c1422a1098dd7eb92d5",
    "tests/quality/git-native-oracle-qualified.test.mjs": "f304b5a0a180bfedd865f8095ce91bdc4e35be6db36ce22f67fdf5cde4caa637",
    "tests/quality/visual-explain-oracle-qualified.test.mjs": "79349b2b94dac5ec8d43e825624eaad616bc5182ee523dd437aee8cd76c38112",
    "tests/quality/ci-execution-oracle-qualified.test.mjs": "9caa130911e10e852d407e16c92645387ac951f719c0295ce8b2d70f419a8de6"
  },
  "sources": {
    "tests/quality/git-quality.mjs": "ddc3246a45461fd1276c7f00d38c607af4acec6c6d08b1040a189df96597ee98",
    "tests/quality/visual-queue.mjs": "be7d75b2910e38ea22fb603d11b9c4a0f554d15517a92b87a7b2a30b4761f35c",
    "tests/quality/ci-local.mjs": "d5ce58f294a7325ef63102c159d95584b8044a5bb87f377e0f278f2d6ff6f2a8"
  },
  "oracle_count": 6,
  "coverage": {
    "tests/quality/git-quality.mjs": {
      "lines": {
        "total": 49,
        "covered": 35,
        "skipped": 0,
        "pct": 71.42
      },
      "functions": {
        "total": 17,
        "covered": 9,
        "skipped": 0,
        "pct": 52.94
      },
      "statements": {
        "total": 55,
        "covered": 38,
        "skipped": 0,
        "pct": 69.09
      },
      "branches": {
        "total": 45,
        "covered": 29,
        "skipped": 0,
        "pct": 64.44
      }
    },
    "tests/quality/ci-local.mjs": {
      "lines": {
        "total": 118,
        "covered": 85,
        "skipped": 0,
        "pct": 72.03
      },
      "functions": {
        "total": 23,
        "covered": 13,
        "skipped": 0,
        "pct": 56.52
      },
      "statements": {
        "total": 140,
        "covered": 93,
        "skipped": 0,
        "pct": 66.42
      },
      "branches": {
        "total": 91,
        "covered": 47,
        "skipped": 0,
        "pct": 51.64
      }
    },
    "tests/quality/visual-queue.mjs": {
      "lines": {
        "total": 105,
        "covered": 28,
        "skipped": 0,
        "pct": 26.66
      },
      "functions": {
        "total": 24,
        "covered": 4,
        "skipped": 0,
        "pct": 16.66
      },
      "statements": {
        "total": 122,
        "covered": 31,
        "skipped": 0,
        "pct": 25.4
      },
      "branches": {
        "total": 76,
        "covered": 16,
        "skipped": 0,
        "pct": 21.05
      }
    }
  },
  "production_gate_passed": false
}
