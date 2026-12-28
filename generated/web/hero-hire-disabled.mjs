export function heroHireDisabled(hasRecruitAction, canRecruit) {
  const isHireDisabled = !hasRecruitAction || !canRecruit
  return isHireDisabled
}
