export function heroHireDisabled(
  hasRecruitAction: boolean,
  canRecruit: boolean,
): boolean {
  const isHireDisabled = !hasRecruitAction || !canRecruit

  return isHireDisabled
}
