# Lanceurs des qualifications P06

Les scripts ci-dessous archivent les opérations des checkouts isolés. Les pointeurs .current nomment leurs dossiers locaux. Après restauration, les recréer à partir des têtes de sauvegarde du relais. Conserver une seule commande d’attente par contrôle. Si une qualification est déjà lancée, reprendre son exécution exacte.

Le premier sous-lot Armée qualifie actuellement ce3cb3b9cd02ac5dc1bc77c2ba6bfc04ecd14891. Le deuxième attend la publication du premier. La projection Créatures attend la publication du deuxième.

Les comparaisons de publication choisissent le dernier Pages réussi au moment de l’exécution.

## goonk-p06-watch.zsh

```zsh
set -eu
repository=pikipiki/heroes3-goonks-and-magic
workflow=$1
branch=$2
revision=$3
proof=$4
event=${5:-push}
mkdir -p "$proof"
runs="repos/$repository/actions/runs"
workflow_runs="repos/$repository/actions/workflows/$workflow/runs"
run_id=''
for discovery in {1..30}; do
  if gh api --method GET "$workflow_runs" -f branch="$branch" -f head_sha="$revision" -f event="$event" -f per_page=1 > "$proof/discovery.json" 2> "$proof/connection.log"; then
    run_id=$(jq -r '.workflow_runs[0].id // empty' "$proof/discovery.json")
    test -z "$run_id" || break
  fi
  sleep 5
done
if test -z "$run_id"; then
  printf 'Contrôle introuvable pour %s à %s\n' "$workflow" "$revision" >&2
  cat "$proof/connection.log" >&2
  exit 1
fi
printf '%s\n' "$run_id" > "$proof/id"
connection_errors=0
while true; do
  if gh api "$runs/$run_id" > "$proof/run.json" 2> "$proof/connection.log"; then
    connection_errors=0
    if test "$(jq -r .status "$proof/run.json")" = completed; then break; fi
  else
    connection_errors=$((connection_errors + 1))
    if test "$connection_errors" -ge 5; then cat "$proof/connection.log" >&2; exit 1; fi
  fi
  sleep 25
done
gh api --paginate --slurp "$runs/$run_id/jobs?per_page=30" > "$proof/jobs.json"
jq -c --slurpfile batch "$proof/jobs.json" '{conclusion,head_sha,url:.html_url,run_attempt,jobs:([$batch[0][].jobs[]]|group_by(.conclusion)|map({key:(.[0].conclusion//"active"),value:length})|from_entries),errors:[$batch[0][].jobs[]|select(.conclusion=="failure" or .conclusion=="cancelled" or .conclusion=="timed_out")|{name,id,conclusion,steps:[.steps[]|select(.conclusion=="failure" or .conclusion=="cancelled")|.name]}]}' "$proof/run.json"
if test "$(jq -r .conclusion "$proof/run.json")" = success; then exit 0; fi
jq -r '.[].jobs[]|select(.conclusion=="failure" or .conclusion=="timed_out")|.id' "$proof/jobs.json" | while read -r job; do
  gh api --allow-escape-sequences "repos/$repository/actions/jobs/$job/logs" > "$proof/job-$job.log" || continue
  rg 'AssertionError|^.*\+   .*(\.mjs|\.mts|\.tsx)|##\[error\]|Error:|^.*timeout' "$proof/job-$job.log" | tail -15 | cut -c1-345 || true
done
exit 1
```

## goonk-p06-pin.zsh

```zsh
set -eu
repository=pikipiki/heroes3-goonks-and-magic
run=$1
candidate=$2
artifacts=$(mktemp -d /private/tmp/goonk-generated-proof.XXXXXX)
gh api "repos/$repository/actions/runs/$run" > "$artifacts/run-meta.json"
gh api --paginate --slurp "repos/$repository/actions/runs/$run/jobs?per_page=30" > "$artifacts/pages.json"
jq -n --slurpfile run "$artifacts/run-meta.json" --slurpfile pages "$artifacts/pages.json" \
  '{headSha:$run[0].head_sha,conclusion:$run[0].conclusion,jobs:[$pages[0][].jobs[]|{name,conclusion,databaseId:.id}]}' > "$artifacts/run.json"
jq -e --arg candidate "$candidate" '.headSha == $candidate and .conclusion == "success" and any(.jobs[]; .name == "reconcile" and .conclusion == "success")' "$artifacts/run.json"
job=$(jq -r '.jobs[] | select(.name == "reconcile") | .databaseId' "$artifacts/run.json")
gh api "repos/$repository/actions/runs/$run/artifacts?name=final-partition-coverage" > "$artifacts/artifact.json"
jq -e '.total_count == 1 and (.artifacts[0].digest | startswith("sha256:"))' "$artifacts/artifact.json"
artifact=$(jq -r '.artifacts[0].id' "$artifacts/artifact.json")
digest=$(jq -r '.artifacts[0].digest | sub("^sha256:";"")' "$artifacts/artifact.json")
gh api --allow-escape-sequences "repos/$repository/actions/jobs/$job/logs" > "$artifacts/producer.log"
grep -Fq "Artifact ID $artifact" "$artifacts/producer.log"
grep -Fq "SHA256 digest of uploaded artifact zip is $digest" "$artifacts/producer.log"
gh api "repos/$repository/actions/artifacts/$artifact/zip" > "$artifacts/evidence.zip"
test "$(shasum -a 256 "$artifacts/evidence.zip" | cut -d' ' -f1)" = "$digest"
unzip -q "$artifacts/evidence.zip" -d "$artifacts"
test "$(cat "$artifacts/qualification-sha.txt")" = "$candidate"
summary=$(shasum -a 256 "$artifacts/coverage-summary.json" | cut -d' ' -f1)
detail=$(shasum -a 256 "$artifacts/coverage-final.json" | cut -d' ' -f1)
expected=$(node --input-type=module -e "import { coveredModules } from './tests/quality/covered-modules.mjs'; console.log(coveredModules.length)")
[[ "$expected" =~ ^[1-9][0-9]+$ ]]
sed "s#/home/runner/work/heroes3-goonks-and-magic/heroes3-goonks-and-magic#$PWD#g" "$artifacts/coverage-summary.json" > "$artifacts/coverage-local.json"
node tests/quality/verify-coverage.mjs "$artifacts/coverage-local.json"
node tests/quality/scope-reconcile.mjs --coverage "$artifacts/coverage-local.json" > "$artifacts/scope-local.json"
jq -e '.ok and .coverageReportChecked' "$artifacts/scope-local.json"
python3 - "$run" "$candidate" "$job" "$artifact" "$digest" "$detail" "$summary" "$expected" <<'PY'
from pathlib import Path
import re,sys
run, sha, job, artifact, digest, detail, summary, count = sys.argv[1:]
workflow = Path('.github/workflows/pages.yml')
text = workflow.read_text()
exact = [
    (r"COVERAGE_EVIDENCE_RUN: '(\d+)'", run, 1),
    (r"COVERAGE_EVIDENCE_SHA: ([0-9a-f]{40})", sha, 1),
    (r"actions/jobs/(\d+)/logs", job, 2),
    (r"Artifact ID (\d+)", artifact, 2),
    (r"artifact zip is ([0-9a-f]{64})", digest, 2),
    (r"([0-9a-f]{64}) tests/quality/coverage/coverage-final.json", detail, 1),
    (r"([0-9a-f]{64}) tests/quality/coverage/coverage-summary.json", summary, 1),
]
for pattern, value, occurrences in exact:
    previous = re.search(pattern, text)[1]
    assert text.count(previous) == occurrences, (pattern, occurrences)
    text = text.replace(previous, value)
text, matches = re.subn(r"(coveredModules\.length,)\d+", r"\g<1>" + count, text)
assert matches == 1
workflow.write_text(text)
PY
printf 'Qualification validée pour %s modules, preuves dans %s\n' "$expected" "$artifacts"
```

## goonk-p06-publish-army.zsh

```zsh
set -eu
repository=pikipiki/heroes3-goonks-and-magic
checkout=$1
proof=$2
output=$3
label=$4
relay_source=$(cat /private/tmp/goonk-p06-troops.current)
relay='docs/typescript-migration/lots/P06-2026-12-26-ARMEE-TROUPES-CODE.md'
cd "$checkout"
export PATH="$(cat /private/tmp/goonk-p06-node.current)/node_modules/.bin:$PATH"
export TMPDIR=/private/tmp
candidate=$(git rev-parse HEAD)
parent=$(git rev-parse HEAD^)
[[ "$(git branch --show-current)" == qualify/p06-army-* ]]
test -z "$(git status --porcelain --untracked-files=no)"
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$parent"
run=$(cat "$proof/id")
jq -e --arg sha "$candidate" '.head_sha == $sha and .conclusion == "success"' "$proof/run.json" >/dev/null
zsh /private/tmp/goonk-p06-pin.zsh "$run" "$candidate"
cp "$relay_source/MIGRATION_TYPESCRIPT.md" MIGRATION_TYPESCRIPT.md
cp "$relay_source/$relay" "$relay"
printf '\n## Publication Armée %s\n\nLa [qualification complète](https://github.com/%s/actions/runs/%s) passe sur `%s`. La preuve authentifiée est épinglée. Les quatre seuils et les tests restent en vigueur. Ce commit change les preuves et les documents. Vérifier la révision publiée avec Pages, puis Safari iPhone.\n' "$label" "$repository" "$run" "$candidate" >> "$relay"
python3 - "$label" "$candidate" "$run" <<'PY'
from pathlib import Path
import sys
migration=Path('MIGRATION_TYPESCRIPT.md')
value=migration.read_text()
heading='## Suivi commun à Codex, Claude et Antigravity\n'
label,revision,run=sys.argv[1:]
status=f'\nP06. Armée {label} passe sa [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/{run}) sur `{revision[:8]}`. Pages et Safari doivent confirmer le nouveau commit de publication.\n'
assert heading in value
migration.write_text(value.replace(heading,heading+status,1))
PY
git add .github/workflows/pages.yml MIGRATION_TYPESCRIPT.md "$relay"
git commit -m "Publier Armée $label avec ses preuves de qualification"
expected=".github/workflows/pages.yml
MIGRATION_TYPESCRIPT.md
$relay"
test "$(git diff --name-only "$candidate" HEAD)" = "$expected"
git push origin HEAD:refs/heads/main
revision=$(git rev-parse HEAD)
printf '%s\n' "$revision" > "$output"
printf 'Armée %s est poussée sur main à %s\n' "$label" "$revision"
```

## goonk-p06-verify-army-release.zsh

```zsh
set -eu
repository=pikipiki/heroes3-goonks-and-magic
revision=$(cat "$1")
pages=$2
safari=$3
shift 3
zsh /private/tmp/goonk-p06-watch.zsh pages.yml main "$revision" "$pages"
for request in "$@"; do
  state=$(gh pr view "$request" -R "$repository" --json state --jq .state)
  if test "$state" = OPEN; then
    gh pr close "$request" -R "$repository" >> "$pages/pull-requests.log" 2>&1 || tail -6 "$pages/pull-requests.log" >&2
  fi
done
zsh /private/tmp/goonk-p06-watch.zsh iphone-simulator.yml main "$revision" "$safari" workflow_run
```

## goonk-p06-qualify-army.zsh

```zsh
set -eu
projection=$1
proof=$2
repository=pikipiki/heroes3-goonks-and-magic
cd "$projection"
test -z "$(git status --porcelain --untracked-files=no)"
branch=$(git branch --show-current)
revision=$(git rev-parse HEAD)
parent=$(git rev-parse HEAD^)
[[ "$branch" == qualify/p06-army-* ]]
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$parent"
mkdir -p "$proof"
git push origin "HEAD:refs/heads/$branch" >"$proof/push.log" 2>&1 || { cat "$proof/push.log" >&2; exit 1; }
zsh /private/tmp/goonk-p06-watch.zsh qualify-lot.yml "$branch" "$revision" "$proof"
```

## goonk-p06-start-army-second-final.zsh

```zsh
set -eu
variant=$1
relay_source=$(cat /private/tmp/goonk-p06-troops.current)
relay='docs/typescript-migration/lots/P06-2026-12-26-ARMEE-TROUPES-CODE.md'
published=$(cat /private/tmp/goonk-p06-army-first-published.current)
pages=/private/tmp/goonk-p06-army-first-pages/run.json
qualification=/private/tmp/goonk-p06-army-final-qualification/run.json
if test "$variant" = after-join; then
  projection=$(cat /private/tmp/goonk-p06-army-second-after-join.current)
  branch=qualify/p06-army-second-after-join-20261226
  projected_first=3b35ac363
else
  projection=$(cat /private/tmp/goonk-p06-army-second-on-troops.current)
  branch=qualify/p06-army-second-exposed-20261226
  projected_first=8e60ac249
fi
cd "$projection"
export PATH="$(cat /private/tmp/goonk-p06-node.current)/node_modules/.bin:$PATH"
export TMPDIR=/private/tmp
candidate=$(git rev-parse HEAD)
first=$(git rev-parse "${published}^")
test -z "$(git status --porcelain --untracked-files=no)"
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$published"
jq -e --arg sha "$first" '.head_sha == $sha and .conclusion == "success"' "$qualification" >/dev/null
jq -e --arg sha "$published" '.head_sha == $sha and .conclusion == "success"' "$pages" >/dev/null
git diff --exit-code "$projected_first" "$published" -- .   ':(exclude)MIGRATION_TYPESCRIPT.md' ':(exclude)docs/typescript-migration/lots/**'   ':(exclude).github/workflows/pages.yml' ':(exclude)work/browser-tests/iphone-simulator.mjs'
git switch -c "$branch"
git reset --soft "$published"
git restore --source=HEAD --staged --worktree -- .github/workflows/pages.yml work/browser-tests/iphone-simulator.mjs
cp "$relay_source/MIGRATION_TYPESCRIPT.md" MIGRATION_TYPESCRIPT.md
cp "$relay_source/$relay" "$relay"
printf '\nLe deuxième sous-lot Armée est réaligné sur la révision Pages `%s`. Les fichiers applicatifs et les tests sont ceux du candidat local `%s`. Lancer le contrôle complet exact avant la publication.\n' "$published" "$candidate" >> "$relay"
git add MIGRATION_TYPESCRIPT.md "$relay"
git diff --cached --check
git commit -m 'Intégrer le rail et le devis Armée' -m 'PR 137, 138, 139 et 141. Le premier sous-lot et le dernier Pages servent de base.' -m 'Visual-change: storybook'
changed=$(git diff --name-only "$candidate" HEAD | grep -v -E '^(\.github/workflows/pages.yml|work/browser-tests/iphone-simulator.mjs|MIGRATION_TYPESCRIPT.md|docs/typescript-migration/lots/)') || true
test -z "$changed"
git diff --exit-code "$published" HEAD -- work/browser-tests/iphone-simulator.mjs
printf '%s\n' "$projection" > /private/tmp/goonk-p06-army-second-active.current
zsh /private/tmp/goonk-p06-qualify-army.zsh "$projection" /private/tmp/goonk-p06-army-second-qualification
```

## goonk-p06-start-creatures-after-army.zsh

```zsh
set -eu
repository=pikipiki/heroes3-goonks-and-magic
checkout=$(cat /private/tmp/goonk-p06-next-presentation.current)
relay_source=$(cat /private/tmp/goonk-p06-troops.current)
relay='docs/typescript-migration/lots/P06-2026-12-26-ARMEE-TROUPES-CODE.md'
published=$(cat /private/tmp/goonk-p06-army-second-published.current)
pages=/private/tmp/goonk-p06-army-second-pages/run.json
qualification=/private/tmp/goonk-p06-army-second-qualification/run.json
branch=qualify/p06-creatures-calendar-20261226
proof=/private/tmp/goonk-p06-creatures-qualification
cd "$checkout"
export PATH="$(cat /private/tmp/goonk-p06-node.current)/node_modules/.bin:$PATH"
export TMPDIR=/private/tmp
candidate=$(git rev-parse HEAD)
projected_army=$(git rev-parse 651e433db)
fixture=tests/fixtures/era-gameplay/rogue-ambush-frontend-revalidation.json
git merge-base --is-ancestor "$projected_army" "$candidate"
git diff --exit-code "$projected_army" "$candidate" -- "$fixture"
first=$(git rev-parse "${published}^")
test -z "$(git status --porcelain --untracked-files=no)"
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$published"
jq -e --arg sha "$first" '.head_sha == $sha and .conclusion == "success"' "$qualification" >/dev/null
jq -e --arg sha "$published" '.head_sha == $sha and .conclusion == "success"' "$pages" >/dev/null
git diff --exit-code "$projected_army" "$published" -- . \
  ':(exclude)MIGRATION_TYPESCRIPT.md' ':(exclude)docs/typescript-migration/lots/**' \
  ':(exclude).github/workflows/pages.yml' ':(exclude)work/browser-tests/iphone-simulator.mjs' \
  ":(exclude)$fixture"
git switch -c "$branch"
git reset --soft "$published"
git restore --source=HEAD --staged --worktree -- .github/workflows/pages.yml work/browser-tests/iphone-simulator.mjs "$fixture"
cp "$relay_source/MIGRATION_TYPESCRIPT.md" MIGRATION_TYPESCRIPT.md
cp "$relay_source/$relay" "$relay"
printf '\nLe groupe Créatures et calendrier est réaligné sur Pages `%s`. La projection `%s` réunit les PR 128, 158 et 159 et le correctif de focus vérifié.\n' "$published" "$candidate" >> "$relay"
git add MIGRATION_TYPESCRIPT.md "$relay"
git diff --cached --check
git commit -m 'Intégrer le conseil, le rang et le calendrier React' -m 'PR 128, 158 et 159.' -m 'Visual-change: storybook'
git diff --exit-code "$candidate" HEAD -- . \
  ':(exclude)MIGRATION_TYPESCRIPT.md' ':(exclude)docs/typescript-migration/lots/**' \
  ':(exclude).github/workflows/pages.yml' ':(exclude)work/browser-tests/iphone-simulator.mjs' \
  ":(exclude)$fixture"
revision=$(git rev-parse HEAD)
git push origin "HEAD:refs/heads/$branch"
zsh /private/tmp/goonk-p06-watch.zsh qualify-lot.yml "$branch" "$revision" "$proof"
```

## goonk-p06-start-creatures-on-live.zsh

```zsh
set -eu
checkout=$(cat /private/tmp/goonk-p06-creatures-on-live.current)
proof=/private/tmp/goonk-p06-creatures-qualification
prior=/private/tmp/goonk-p06-army-second-qualification/run.json
base=$(cat /private/tmp/goonk-p06-army-first-published.current)
branch=qualify/p06-creatures-on-first-army-20261226
cd "$checkout"
jq -e '.status == "completed" and .conclusion != "success"' "$prior" >/dev/null
test -z "$(git status --porcelain --untracked-files=no)"
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$base"
test "$(git rev-parse HEAD^)" = "$base"
revision=$(git rev-parse HEAD)
git switch -c "$branch"
git push origin "HEAD:refs/heads/$branch"
zsh /private/tmp/goonk-p06-watch.zsh qualify-lot.yml "$branch" "$revision" "$proof"
```

## goonk-p06-publish-creatures.zsh

```zsh
set -eu
repository=pikipiki/heroes3-goonks-and-magic
checkout=$1
proof=$2
output=$3
label=$4
relay_source=$(cat /private/tmp/goonk-p06-troops.current)
relay='docs/typescript-migration/lots/P06-2026-12-26-ARMEE-TROUPES-CODE.md'
cd "$checkout"
export PATH="$(cat /private/tmp/goonk-p06-node.current)/node_modules/.bin:$PATH"
export TMPDIR=/private/tmp
candidate=$(git rev-parse HEAD)
parent=$(git rev-parse HEAD^)
[[ "$(git branch --show-current)" == qualify/p06-creatures-* ]]
test -z "$(git status --porcelain --untracked-files=no)"
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$parent"
run=$(cat "$proof/id")
jq -e --arg sha "$candidate" '.head_sha == $sha and .conclusion == "success"' "$proof/run.json" >/dev/null
zsh /private/tmp/goonk-p06-pin.zsh "$run" "$candidate"
cp "$relay_source/MIGRATION_TYPESCRIPT.md" MIGRATION_TYPESCRIPT.md
cp "$relay_source/$relay" "$relay"
printf '\n## Publication %s\n\nLa [qualification complète](https://github.com/%s/actions/runs/%s) passe sur `%s`. La preuve authentifiée est épinglée. Les quatre seuils et les tests restent en vigueur. Ce commit change les preuves et les documents. Vérifier la révision publiée avec Pages, puis Safari iPhone.\n' "$label" "$repository" "$run" "$candidate" >> "$relay"
python3 - "$label" "$candidate" "$run" <<'PY'
from pathlib import Path
import sys
migration=Path('MIGRATION_TYPESCRIPT.md')
value=migration.read_text()
heading='## Suivi commun à Codex, Claude et Antigravity\n'
label,revision,run=sys.argv[1:]
status=f'\nP06. {label} passe sa [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/{run}) sur `{revision[:8]}`. Pages et Safari doivent confirmer le nouveau commit de publication.\n'
assert heading in value
migration.write_text(value.replace(heading,heading+status,1))
PY
git add .github/workflows/pages.yml MIGRATION_TYPESCRIPT.md "$relay"
git commit -m "Publier $label avec ses preuves de qualification"
expected=".github/workflows/pages.yml
MIGRATION_TYPESCRIPT.md
$relay"
test "$(git diff --name-only "$candidate" HEAD)" = "$expected"
git push origin HEAD:refs/heads/main
revision=$(git rev-parse HEAD)
printf '%s\n' "$revision" > "$output"
printf '%s est poussé sur main à %s\n' "$label" "$revision"
```

## goonk-p06-start-buildings-after-creatures.zsh

```zsh
set -eu
work=$(cat /private/tmp/goonk-p06-buildings-on-creatures.current)
relay_src=$(cat /private/tmp/goonk-p06-troops.current)
relay=docs/typescript-migration/lots/P06-2026-12-26-ARMEE-TROUPES-CODE.md
published=$(cat /private/tmp/goonk-p06-creatures-published.current)
branch=qualify/p06-buildings-after-creatures-20261226
proof=/private/tmp/goonk-p06-buildings-qualification
cd "$work"
export PATH="$(cat /private/tmp/goonk-p06-node.current)/node_modules/.bin:$PATH" TMPDIR=/private/tmp
candidate=$(git rev-parse HEAD)
base=$(git rev-parse HEAD^)
test -z "$(git status --porcelain --untracked-files=no)"
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$published"
jq -e --arg sha "$base" '.head_sha == $sha and .conclusion == "success"' /private/tmp/goonk-p06-creatures-qualification/run.json >/dev/null
jq -e --arg sha "$published" '.head_sha == $sha and .conclusion == "success"' /private/tmp/goonk-p06-creatures-pages/run.json >/dev/null
git diff --exit-code "$base" "$published" -- . ':(exclude)MIGRATION_TYPESCRIPT.md' ':(exclude)docs/typescript-migration/lots/**' ':(exclude).github/workflows/pages.yml'
git switch -c "$branch"
git reset --soft "$published"
git restore --source=HEAD --staged --worktree -- .github/workflows/pages.yml
cp "$relay_src/MIGRATION_TYPESCRIPT.md" MIGRATION_TYPESCRIPT.md
cp "$relay_src/$relay" "$relay"
printf '\nLes PR 160, 161 et 162 sont compilées dans la projection Bâtiments `%s` et reprises sur Pages `%s`. Les 63 essais et les 14 modules ciblés sont documentés.\n' "$candidate" "$published" >> "$relay"
git add MIGRATION_TYPESCRIPT.md "$relay"
git diff --cached --check
git commit -m 'Intégrer les cartes, détails et commandes des bâtiments' -m 'PR 160, 161 et 162.' -m 'Visual-change: storybook'
git diff --exit-code "$candidate" HEAD -- . ':(exclude)MIGRATION_TYPESCRIPT.md' ':(exclude)docs/typescript-migration/lots/**' ':(exclude).github/workflows/pages.yml'
revision=$(git rev-parse HEAD)
git push origin "HEAD:refs/heads/$branch"
zsh /private/tmp/goonk-p06-watch.zsh qualify-lot.yml "$branch" "$revision" "$proof"
```

## goonk-p06-start-commander-coverage.zsh

```zsh
set -eu
repository=pikipiki/heroes3-goonks-and-magic
previous=52014333654
checkout=$(cat /private/tmp/goonk-p06-adventure-loading.current)
branch=qualify/p06-commander-equipment-loading-coverage-20261226
proof=/private/tmp/goonk-p06-commander-equipment-loading-coverage
cd "$checkout"
test "$(gh run view "$previous" -R "$repository" --json status --jq .status)" = completed
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$(git rev-parse HEAD^)"
test -z "$(git status --porcelain --untracked-files=no)"
test "$(git rev-parse --short HEAD)" = e2d60d34e
git switch -c "$branch"
revision=$(git rev-parse HEAD)
git push origin "HEAD:refs/heads/$branch"
zsh /private/tmp/goonk-p06-watch.zsh qualify-lot.yml "$branch" "$revision" "$proof"
```

## Reprise après Commandant, Équipement et Chargement

Le dernier Pages confirmé est 7e829b4ba947d86f67b1a5f39658203dd0bea468, run 52027424355. Armée est préparé sur ce parent, SHA 689f839f903c61c447282ea77448ea3252036423, branche qualify/p06-army-second-exact-pages-20261227 et exécution 52030256384. Si la commande 77670 existe, continuer à la joindre. Si son environnement a disparu, récupérer la branche exacte et suivre cette même exécution. Ne pas pousser de nouveau sur la branche active.

Pour une relance ciblée, vérifier que la tentative précédente est terminale, relancer ses jobs en échec et utiliser un seul suivi. Le lanceur local de suivi accepte après l’événement un sixième argument avec le numéro de tentative minimal. Pendant le court état intermédiaire où l’API conserve la tentative précédente, le lanceur n’accepte un résultat terminal que s’il atteint ce numéro.

Bâtiments 7512e6ccc et Présentations 7111e6dc2 sont des projections applicatives. Les préparer avec le dernier SHA Pages quand le parent de leur arbre est identique hors des preuves Pages et du relais. Conserver ces deux catégories de fichiers depuis la version publique et depuis la fiche de session. Le lanceur local /private/tmp/goonk-p06-start-prepared-group.zsh compare d’abord les arbres et la preuve du déploiement. Il applique le diff du lot, passe le hook, pousse la branche de qualification puis lance le suivi. L’option `prepare` en dernier argument crée seulement le commit local.
