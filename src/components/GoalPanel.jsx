import { getColor, getPeriod } from '../goals'
import { formatShortDay } from '../time'

function GoalItem({ goal, depth, ...props }) {
  const { goals, categories, selectedIds, onSelect, onSelectSchedules, onEdit } = props
  const children = goals.filter((g) => g.parent_goal_id === goal.goal_id)
  const category = categories.find((c) => c.category_id === goal.category_id)
  const period = getPeriod(goals, goal)
  const isSelected = selectedIds.includes(goal.goal_id)

  const toggle = () => onSelect(goal.goal_id, !isSelected)

  return (
    <li>
      {/* 체크박스와 여백은 목표를 체크하고, 제목은 달력에서 이 목표의 일정들을 모두 선택한다. */}
      <div
        className="goal"
        style={{ paddingLeft: 10 + depth * 22, '--color': getColor(goal.goal_id) }}
        onClick={(event) => !event.target.closest('button, input') && toggle()}
      >
        <input type="checkbox" checked={isSelected} aria-label={goal.title} onChange={toggle} />
        <span className="goal-name">
          <button
            type="button"
            className={`goal-title ${goal.is_completed ? 'done' : ''}`}
            title="이 목표의 일정 모두 선택"
            onClick={() => onSelectSchedules(goal)}
          >{goal.title}</button>
          <small>{category?.name}</small>
        </span>
        {period && (
          <span className="goal-period" title="첫 일정 ~ 마지막 일정">
            {period[0] === period[1] ? formatShortDay(period[0]) : period.map(formatShortDay).join('~')}
          </span>
        )}
        <button type="button" className="goal-edit" aria-label={`${goal.title} 수정`} onClick={() => onEdit(goal)}>
          수정
        </button>
      </div>
      {children.length > 0 && (
        <ul>
          {children.map((child) => <GoalItem key={child.goal_id} {...props} goal={child} depth={depth + 1} />)}
        </ul>
      )}
    </li>
  )
}

export default function GoalPanel({ onAdd, ...props }) {
  const roots = props.goals.filter((goal) => goal.parent_goal_id === null)

  return (
    <aside className="panel">
      <header className="panel-header">
        <h2>목표</h2>
        <button type="button" onClick={onAdd}>목표 추가</button>
      </header>
      {roots.length === 0 && <p className="hint">무엇을 해야 하나요? 목표를 추가하면 할 수 있는 시간을 찾아 드려요.</p>}
      <ul className="goal-tree">
        {roots.map((goal) => <GoalItem key={goal.goal_id} {...props} goal={goal} depth={0} />)}
      </ul>
    </aside>
  )
}
