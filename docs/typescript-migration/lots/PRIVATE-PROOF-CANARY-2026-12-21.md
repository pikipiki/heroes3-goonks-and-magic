# Isolated credential verification

Read-only proof credential is used exclusively by the proof-verification job. Pin metadata is supplied in a separate Actions secret rather than committed to the public repository. No contents of the private proof, token, or receipt identifiers are exported. The second job uses only the native GitHub token and writes a public constant marker to a dedicated non-main branch with compare-and-swap. No application deployment or migration approval is implied.
