#!/usr/bin/env bash

close_docker_if_idle() {
  if ! command -v docker >/dev/null 2>&1 || [[ -n ${DOCKER_HOST-} ]]; then
    printf '%s\n' 'Vérification de Docker Desktop ignorée sur cet environnement.'
    return 0
  fi

  local context endpoint desktop_status containers
  context=$(docker context show) || return 1
  if [[ $context != desktop-linux ]]; then
    printf 'Docker Desktop conservé avec le contexte %s.\n' "$context"
    return 0
  fi
  endpoint=$(docker context inspect desktop-linux --format '{{.Endpoints.docker.Host}}') || return 1
  if [[ $endpoint != unix://* ]]; then
    printf '%s\n' 'Docker Desktop conservé avec ce point de connexion.'
    return 0
  fi
  desktop_status=$(docker desktop status --format json) || return 1
  if [[ ! $desktop_status =~ \"Status\"[[:space:]]*:[[:space:]]*\"running\" ]]; then
    printf '%s\n' 'Docker Desktop est déjà hors service.'
    return 0
  fi

  containers=$(docker --context desktop-linux ps --format '{{.Names}}') || return 1
  if [[ -n $containers ]]; then
    printf 'Docker Desktop reste ouvert pour les conteneurs actifs.\n%s\n' "$containers"
    return 0
  fi
  docker desktop stop --timeout 30
}

command_status=0
close_status=0
if [[ $# -gt 0 ]]; then
  if [[ $1 != -- || $# -lt 2 ]]; then
    printf '%s\n' 'Usage: close-if-idle.sh [-- commande arguments...]' >&2
    exit 2
  fi
  shift
  "$@" || command_status=$?
fi
close_docker_if_idle || close_status=$?
if [[ $command_status -ne 0 ]]; then
  exit "$command_status"
fi
exit "$close_status"
