import { useState } from 'react'
import { api, toConditionIds, toExpression } from '../api'
import CategoryManager from './CategoryManager'
import ConditionPicker from './ConditionPicker'
import Dialog from './Dialog'

const INPUT_TYPES = { text: 'text', number: 'number', date: 'date' }

function getDescendantIds(goals, id) {
  const children = goals.filter((g) => g.parent_goal_id === id)
  return [id, ...children.flatMap((child) => getDescendantIds(goals, child.goal_id))]
}

export default function GoalForm({ goal, parentId, data, reload, onClose, onSaved, onAddChild }) {
  const { goals, categories, conditions } = data
  const [title, setTitle] = useState(goal?.title ?? '')
  const [categoryId, setCategoryId] = useState(goal?.category_id ?? '')
  const [parent, setParent] = useState(goal ? goal.parent_goal_id : parentId)
  const [isCompleted, setIsCompleted] = useState(goal?.is_completed ?? false)
  const [values, setValues] = useState(goal?.attribute_values ?? {})
  const [selected, setSelected] = useState(toConditionIds(goal?.required_condition))
  const [isManaging, setIsManaging] = useState(false)
  const [error, setError] = useState('')

  const category = categories.find((c) => c.category_id === categoryId)
  const excluded = goal ? getDescendantIds(goals, goal.goal_id) : []

  function selectCategory(id) {
    setCategoryId(id)
    setValues({})
    setSelected(toConditionIds(categories.find((c) => c.category_id === id)?.default_condition))
  }

  async function save(event) {
    event.preventDefault()
    const attribute_values = {}
    for (const { attribute_id, attr_type } of category.attributes) {
      const value = values[attribute_id]
      if (attr_type === 'boolean') attribute_values[attribute_id] = value ?? false
      else if (value !== undefined && value !== '') {
        attribute_values[attribute_id] = attr_type === 'number' ? Number(value) : value
      }
    }
    const body = { title, parent_goal_id: parent, attribute_values, required_condition: toExpression(selected) }

    try {
      const saved = goal
        ? await api.put(`/goals/${goal.goal_id}`, { ...body, is_completed: isCompleted })
        : await api.post('/goals', { ...body, category_id: categoryId })
      await onSaved(saved.goal_id)
    } catch (e) {
      setError(e.message)
    }
  }

  async function remove() {
    try {
      await api.delete(`/goals/${goal.goal_id}`)
      await onSaved(null)
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <Dialog title={goal ? '목표 수정' : '목표 추가'} onClose={onClose}>
      <form onSubmit={save}>
        <label className="field">
          <span>목표</span>
          <input
            value={title}
            required
            autoFocus
            maxLength={200}
            placeholder="예: 기출문제 풀기"
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <div className="field">
          <span>분류</span>
          <div className="row">
            <select
              value={categoryId}
              required
              aria-label="분류"
              disabled={Boolean(goal)}
              onChange={(e) => selectCategory(Number(e.target.value))}
            >
              <option value="" disabled>선택</option>
              {categories.map((c) => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}
            </select>
            {!goal && <button type="button" onClick={() => setIsManaging(true)}>분류 관리</button>}
          </div>
        </div>

        {category?.attributes.map(({ attribute_id, name, attr_type, is_required }) => (
          <label key={attribute_id} className="field">
            <span>{name}{is_required && ' (필수)'}</span>
            {attr_type === 'boolean' ? (
              <input
                type="checkbox"
                checked={values[attribute_id] ?? false}
                onChange={(e) => setValues({ ...values, [attribute_id]: e.target.checked })}
              />
            ) : (
              <input
                type={INPUT_TYPES[attr_type]}
                step="any"
                required={is_required}
                value={values[attribute_id] ?? ''}
                onChange={(e) => setValues({ ...values, [attribute_id]: e.target.value })}
              />
            )}
          </label>
        ))}

        <label className="field">
          <span>상위 목표</span>
          <select value={parent ?? ''} onChange={(e) => setParent(e.target.value ? Number(e.target.value) : null)}>
            <option value="">없음</option>
            {goals.filter((g) => !excluded.includes(g.goal_id)).map((g) => (
              <option key={g.goal_id} value={g.goal_id}>{g.title}</option>
            ))}
          </select>
        </label>

        <div className="field">
          <span>필요한 조건</span>
          <ConditionPicker
            conditions={conditions}
            selected={selected}
            onChange={setSelected}
            onConditionsChanged={reload}
          />
        </div>

        {goal && (
          <label className="check">
            <input type="checkbox" checked={isCompleted} onChange={(e) => setIsCompleted(e.target.checked)} />
            목표 완료
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <footer className="dialog-footer">
          {goal && <button type="button" className="danger" onClick={remove}>삭제</button>}
          {goal && <button type="button" onClick={() => onAddChild(goal.goal_id)}>하위 목표 추가</button>}
          <button type="submit" className="primary">저장</button>
        </footer>
      </form>
      {isManaging && <CategoryManager data={data} reload={reload} onClose={() => setIsManaging(false)} />}
    </Dialog>
  )
}
