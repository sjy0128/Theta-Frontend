import { useState } from 'react'
import { api } from '../api'
import { WEEKDAYS, formatDay, getWeekday, toEndClock, toInputClock } from '../time'
import Dialog from './Dialog'

// 반복 시간표(weekly)와 날짜별 예외(exception)를 함께 다룬다. 둘 다 없으면 새로 등록한다.
export default function SlotDialog({ day, start, end, weekly, exception, environments, save, onClose }) {
  const [scope, setScope] = useState(weekly || exception ? 'day' : 'weekly')
  const [range, setRange] = useState({ start, end: toInputClock(end) })
  const [environmentId, setEnvironmentId] = useState(
    exception?.environment_id ?? weekly?.environment_id ?? environments[0]?.environment_id,
  )
  const [error, setError] = useState('')

  const weekday = getWeekday(day)
  const [weekdays, setWeekdays] = useState([weekday])
  const existing = scope === 'weekly'
    ? weekly && `/timetable/weekly/${weekly.weekly_timetable_id}`
    : exception && `/timetable/exceptions/${exception.timetable_exception_id}`

  function changeScope(next) {
    setScope(next)
    // 매주 시간표를 고칠 때는 예외로 잘리기 전의 전체 구간을 보여 준다.
    const source = next === 'weekly' && weekly
      ? { start: weekly.start_time, end: weekly.end_time }
      : { start, end }
    setRange({ start: source.start, end: toInputClock(source.end) })
    setError('')
  }

  async function run(action) {
    try {
      await save(action)
      onClose()
    } catch (e) {
      setError(e.message)
    }
  }

  function submit(event) {
    event.preventDefault()
    const body = {
      ...(scope === 'day' ? { exception_date: day } : weekly ? { weekday } : { weekdays }),
      start_time: range.start,
      end_time: toEndClock(range.end),
      environment_id: environmentId,
    }
    run((query) => (existing
      ? api.put(existing + query, body)
      : api.post(`/timetable/${scope === 'weekly' ? 'weekly' : 'exceptions'}${query}`, body)))
  }

  return (
    <Dialog title="시간표" onClose={onClose}>
      <form onSubmit={submit}>
        {!exception && (
          <div className="segmented" role="group" aria-label="적용 범위">
            <button type="button" aria-pressed={scope === 'weekly'} onClick={() => changeScope('weekly')}>
              매주{weekly && ` ${WEEKDAYS[weekday]}요일`}
            </button>
            <button type="button" aria-pressed={scope === 'day'} onClick={() => changeScope('day')}>
              {formatDay(day)}만
            </button>
          </div>
        )}
        {scope === 'weekly' && !weekly && (
          <div className="weekdays" role="group" aria-label="요일">
            {WEEKDAYS.map((name, i) => (
              <label key={name} className="chip">
                <input
                  type="checkbox"
                  checked={weekdays.includes(i)}
                  onChange={() => setWeekdays(
                    weekdays.includes(i) ? weekdays.filter((w) => w !== i) : [...weekdays, i],
                  )}
                />
                {name}
              </label>
            ))}
          </div>
        )}
        {exception && <p className="hint">{formatDay(day)}에만 적용되는 시간표예요. 삭제하면 원래 시간표로 돌아갑니다.</p>}
        <label className="field">
          <span>환경</span>
          <select value={environmentId} onChange={(e) => setEnvironmentId(Number(e.target.value))}>
            {environments.map((e) => <option key={e.environment_id} value={e.environment_id}>{e.name}</option>)}
          </select>
        </label>
        <div className="row">
          <label className="field">
            <span>시작</span>
            <input
              type="time"
              value={range.start}
              required
              onChange={(e) => setRange({ ...range, start: e.target.value })}
            />
          </label>
          <label className="field">
            <span>종료{range.end === '00:00' && ' (자정)'}</span>
            <input
              type="time"
              value={range.end}
              required
              onChange={(e) => setRange({ ...range, end: e.target.value })}
            />
          </label>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <footer className="dialog-footer">
          {existing && (
            <button type="button" className="danger" onClick={() => run((query) => api.delete(existing + query))}>
              삭제
            </button>
          )}
          <button type="submit" className="primary" disabled={scope === 'weekly' && weekdays.length === 0}>저장</button>
        </footer>
      </form>
    </Dialog>
  )
}
