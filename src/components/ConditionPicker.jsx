import { useState } from 'react'
import { api } from '../api'

export default function ConditionPicker({ conditions, selected, onChange, onConditionsChanged }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const toggle = (id) =>
    onChange(selected.includes(id) ? selected.filter((i) => i !== id) : [...selected, id])

  async function add() {
    if (!name.trim()) return
    try {
      const condition = await api.post('/conditions', { name })
      await onConditionsChanged()
      onChange([...selected, condition.condition_id])
      setName('')
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="condition-picker">
      {conditions.map((condition) => (
        <label key={condition.condition_id} className="chip">
          <input
            type="checkbox"
            checked={selected.includes(condition.condition_id)}
            onChange={() => toggle(condition.condition_id)}
          />
          {condition.name}
        </label>
      ))}
      <span className="inline-add">
        <input
          value={name}
          placeholder="새 조건 (예: 컴퓨터)"
          aria-label="새 조건 이름"
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              add()
            }
          }}
        />
        <button type="button" onClick={add}>추가</button>
      </span>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}
