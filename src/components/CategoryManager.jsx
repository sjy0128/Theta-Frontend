import { useState } from 'react'
import { api, toConditionIds, toExpression } from '../api'
import ConditionPicker from './ConditionPicker'
import Dialog from './Dialog'

const TYPES = { text: '텍스트', number: '숫자', date: '날짜', boolean: '예/아니요' }

function CategoryForm({ category, conditions, reload, onDone }) {
  const [name, setName] = useState(category?.name ?? '')
  const [attributes, setAttributes] = useState(
    (category?.attributes ?? []).map((a) => ({ ...a, key: a.attribute_id })),
  )
  const [selected, setSelected] = useState(toConditionIds(category?.default_condition))
  const [error, setError] = useState('')

  const change = (key, changes) =>
    setAttributes(attributes.map((a) => (a.key === key ? { ...a, ...changes } : a)))

  async function save(event) {
    event.preventDefault()
    const removed = (category?.attributes ?? []).filter(
      (old) => !attributes.some((a) => a.attribute_id === old.attribute_id),
    )
    if (removed.length && !window.confirm(
      `${removed.map((a) => a.name).join(', ')} 항목을 없애면 목표에 적어 둔 내용도 지워집니다. 계속할까요?`,
    )) return

    const body = {
      name,
      default_condition: toExpression(selected),
      attributes: attributes.map(({ attribute_id = null, name, attr_type, is_required }) => ({
        attribute_id, name, attr_type, is_required,
      })),
    }
    try {
      await (category ? api.put(`/categories/${category.category_id}`, body) : api.post('/categories', body))
      await reload()
      onDone()
    } catch (e) {
      setError(e.message)
    }
  }

  async function remove() {
    try {
      await api.delete(`/categories/${category.category_id}`)
      await reload()
      onDone()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <form onSubmit={save}>
      <label className="field">
        <span>분류 이름</span>
        <input
          value={name}
          required
          autoFocus
          maxLength={100}
          placeholder="예: 실기 공부"
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="field">
        <span>목표마다 적을 항목</span>
        {attributes.map((attribute) => (
          <div key={attribute.key} className="row">
            <input
              value={attribute.name}
              required
              maxLength={100}
              aria-label="항목 이름"
              placeholder="예: 시험일"
              onChange={(e) => change(attribute.key, { name: e.target.value })}
            />
            <select
              value={attribute.attr_type}
              aria-label="항목 종류"
              onChange={(e) => change(attribute.key, { attr_type: e.target.value })}
            >
              {Object.entries(TYPES).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
            </select>
            <label className="check">
              <input
                type="checkbox"
                checked={attribute.is_required}
                onChange={(e) => change(attribute.key, { is_required: e.target.checked })}
              />
              필수
            </label>
            <button
              type="button"
              className="icon"
              aria-label={`${attribute.name || '항목'} 삭제`}
              onClick={() => setAttributes(attributes.filter((a) => a.key !== attribute.key))}
            >✕</button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setAttributes([
            ...attributes, { key: crypto.randomUUID(), name: '', attr_type: 'text', is_required: false },
          ])}
        >항목 추가</button>
      </div>
      <div className="field">
        <span>기본 조건</span>
        <ConditionPicker
          conditions={conditions}
          selected={selected}
          onChange={setSelected}
          onConditionsChanged={reload}
        />
        <small className="hint">새 목표를 만들 때만 복사됩니다. 이미 만든 목표는 바뀌지 않아요.</small>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <footer className="dialog-footer">
        {category && <button type="button" className="danger" onClick={remove}>삭제</button>}
        <button type="button" onClick={onDone}>목록으로</button>
        <button type="submit" className="primary">저장</button>
      </footer>
    </form>
  )
}

export default function CategoryManager({ data, reload, onClose }) {
  const [editing, setEditing] = useState(data.categories.length ? undefined : null)

  return (
    <Dialog title="분류 관리" onClose={onClose}>
      {editing === undefined ? (
        <>
          <ul className="simple-list">
            {data.categories.map((category) => (
              <li key={category.category_id}>
                <span>{category.name}</span>
                <button type="button" onClick={() => setEditing(category)}>수정</button>
              </li>
            ))}
          </ul>
          <footer className="dialog-footer">
            <button type="button" className="primary" onClick={() => setEditing(null)}>분류 추가</button>
          </footer>
        </>
      ) : (
        <CategoryForm
          category={editing}
          conditions={data.conditions}
          reload={reload}
          onDone={() => setEditing(undefined)}
        />
      )}
    </Dialog>
  )
}
