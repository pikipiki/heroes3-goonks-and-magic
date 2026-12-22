#!/usr/bin/env bash
set -euo pipefail
report="$RUNNER_TEMP/step-durations.json"
checks="$RUNNER_TEMP/packaged-check-durations.tsv"
touch "$checks"

gh api --paginate "repos/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/attempts/$GITHUB_RUN_ATTEMPT/jobs?per_page=100" --jq '.jobs[]' |
  jq -s --rawfile checks "$checks" '
    def seconds: (.completed_at | fromdate) - (.started_at | fromdate);
    {
      jobs: [
        .[] | select((.name | startswith("Verify ")) and .completed_at != null)
        | {
            name,
            conclusion,
            seconds: seconds,
            steps: [.steps[] | select(.completed_at != null and .started_at != null) | {name, seconds: seconds}]
              | sort_by(-.seconds)
          }
      ] | sort_by(-.seconds),
      packagedChecks: [
        $checks | split("\n")[] | select(. != "") | split("\t") | {name: .[1], seconds: (.[0] | tonumber)}
      ] | sort_by(-.seconds)
    }' > "$report"

jq -e '.jobs | length > 0' "$report" > /dev/null
jq -r '
  def minutes: (. / 6 | round / 10 | tostring) + " min";
  "## Durations", "",
  "| Job | Step | Duration |", "| --- | --- | ---: |",
  (.jobs[] | .name as $job
    | "| **\($job)** | whole job | **\(.seconds | minutes)** |",
      (.steps[] | select(.seconds >= 60) | "| | \(.name) | \(.seconds | minutes) |")),
  "",
  (select(.packagedChecks | length > 0)
    | "| Packaged check | Duration |", "| --- | ---: |",
      (.packagedChecks[] | "| \(.name) | \(.seconds | minutes) |"))
' "$report" | tee -a "$GITHUB_STEP_SUMMARY"
