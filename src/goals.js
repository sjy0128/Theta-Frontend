// 목표 자신과 모든 하위 목표
export const getFamily = (goals, goal) => [
  goal,
  ...goals.filter((g) => g.parent_goal_id === goal.goal_id).flatMap((child) => getFamily(goals, child)),
]

// 하위 목표까지 포함해 첫 일정의 시작일과 마지막 일정의 종료일을 구한다.
export function getPeriod(goals, goal) {
  const family = getFamily(goals, goal).filter((g) => g.first_start_at)
  if (!family.length) return null
  return [
    family.map((g) => g.first_start_at).sort()[0].slice(0, 10),
    family.map((g) => g.last_end_at).sort().at(-1).slice(0, 10),
  ]
}

const COLORS = ['#d946a0', '#3b82f6', '#7c5cfc', '#0ea5a0', '#f28c28', '#e5484d']

// 목표마다 늘 같은 색을 쓴다. 목표가 없는 일정은 회색으로 남긴다.
export const getColor = (goalId) => (goalId ? COLORS[goalId % COLORS.length] : undefined)
