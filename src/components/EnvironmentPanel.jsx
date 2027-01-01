import { useState } from 'react'
import { api } from '../api'
import ConditionPicker from './ConditionPicker'
import Dialog from './Dialog'

function EnvironmentForm({ environment, conditions, reload, save, onClose }) {
  const [name, setName] = useState(environment?.name ?? '')
  const [selected, setSelected] = useState(environment?.conditions.map((c) => c.condition_id) ?? [])
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    const body = { name, condition_ids: selected }
    try {
      await save((query) => (environment
        ? api.put(`/environments/${environment.environment_id}${query}`, body)
        : api.post('/environments', body)))
      onClose()
    } catch (e) {
      setError(e.message)
    }
  }

  async function remove() {
    try {
      await save(() => api.delete(`/environments/${environment.environment_id}`))
      onClose()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <Dialog title={environment ? '환경 수정' : '환경 추가'} onClose={onClose}>
      <form onSubmit={submit}>
        <label className="field">
          <span>이름</span>
          <input
            value={name}
            required
            autoFocus
            maxLength={100}
            placeholder="예: 기숙사, 교실(자습)"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className="field">
          <span>이곳에서 되는 것</span>
          <ConditionPicker
            conditions={conditions}
            selected={selected}
            onChange={setSelected}
            onConditionsChanged={reload}
          />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <footer className="dialog-footer">
          {environment && <button type="button" className="danger" onClick={remove}>삭제</button>}
          <button type="submit" className="primary">저장</button>
        </footer>
      </form>
    </Dialog>
  )
}

export default function EnvironmentPanel({ environments, conditions, reload, save }) {
  const [editing, setEditing] = useState(undefined)
  const [error, setError] = useState('')

  async function removeCondition(condition) {
    try {
      await api.delete(`/conditions/${condition.condition_id}`)
      await reload()
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <aside className="panel">
      <header className="panel-header">
        <h2>환경</h2>
        <button type="button" onClick={() => setEditing(null)}>환경 추가</button>
      </header>
      {environments.length === 0 && <p className="hint">도서관이나 기숙사처럼 시간을 보내는 곳과, 그곳에서 되는 것을 적어 주세요.</p>}
      <ul className="environment-list">
        {environments.map((environment) => (
          <li key={environment.environment_id}>
            <button type="button" onClick={() => setEditing(environment)}>
              <b>{environment.name}</b>
              <small>{environment.conditions.map((c) => c.name).join(', ') || '되는 것 없음'}</small>
            </button>
          </li>
        ))}
      </ul>
      {conditions.length > 0 && (
        <details>
          <summary>조건 정리</summary>
          <ul className="simple-list">
            {conditions.map((condition) => (
              <li key={condition.condition_id}>
                <span>{condition.name}</span>
                <button type="button" onClick={() => removeCondition(condition)}>삭제</button>
              </li>
            ))}
          </ul>
          {error && <p className="error" role="alert">{error}</p>}
        </details>
      )}
      {editing !== undefined && (
        <EnvironmentForm
          environment={editing}
          {...{ conditions, reload, save }}
          onClose={() => setEditing(undefined)}
        />
      )}
    </aside>
  )
}
