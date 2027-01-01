import { getFamily, getPeriod } from '../goals'
import { formatShortDay } from '../time'

function GoalItem({ goal, depth, ...props }) {
  const { goals, categories, selectedId, shownIds, onSelect, onShow, onEdit, onAddChild, onToggle } = props
  const children = goals.filter((g) => g.parent_goal_id === goal.goal_id)
  const isSelected = goal.goal_id === selectedId
  const category = categories.find((c) => c.category_id === goal.category_id)
  const period = getPeriod(goals, goal)
  const isShown = shownIds.includes(goal.goal_id)

  return (
    <li>
      <div className={`goal ${isSelected ? 'selected' : ''}`} style={{ paddingLeft: 8 + depth * 18 }}>
        <input
          type="checkbox"
          checked={isShown}
          aria-label={`${goal.title} 일정 보기`}
          title="달력에서 이 목표의 일정 보기"
          onChange={() => onShow(getFamily(goals, goal).map((g) => g.goal_id), !isShown)}
        />
        <button
          type="button"
          className={`goal-title ${goal.is_completed ? 'done' : ''}`}
          aria-pressed={isSelected}
          onClick={() => onSelect(isSelected ? null : goal.goal_id)}
        >
          {goal.title}
          <small>{category?.name}</small>
        </button>
        {period && (
          <span className="goal-period" title="첫 일정 ~ 마지막 일정">
            {period[0] === period[1] ? formatShortDay(period[0]) : period.map(formatShortDay).join('~')}
          </span>
        )}
        {isSelected && (
          <span className="goal-actions">
            <button type="button" onClick={() => onToggle(goal)}>{goal.is_completed ? '완료 취소' : '완료'}</button>
            <button type="button" onClick={() => onAddChild(goal)}>하위 추가</button>
            <button type="button" onClick={() => onEdit(goal)}>수정</button>
          </span>
        )}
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
      <p className="hint">
        {roots.length
          ? '체크한 목표의 일정만 달력에 또렷하게 보여요.'
          : '무엇을 해야 하나요? 목표를 추가하면 할 수 있는 시간을 찾아 드려요.'}
      </p>
      <ul className="goal-tree">
        {roots.map((goal) => <GoalItem key={goal.goal_id} {...props} goal={goal} depth={0} />)}
      </ul>
    </aside>
  )
}
