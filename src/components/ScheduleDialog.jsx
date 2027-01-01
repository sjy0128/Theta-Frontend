import { useEffect, useState } from 'react'
import { api } from '../api'
import { addDays, formatDay, toClock, toDateTime, toInputClock, toMinutes } from '../time'
import Dialog from './Dialog'
import UnmetList from './UnmetList'

const SEARCH_DAYS = 14

const clampEnd = (start, limit) => toClock(Math.min(toMinutes(start) + 60, toMinutes(limit)))

export default function ScheduleDialog({ schedule, initial, goals, onClose, onSaved }) {
  const [goalId, setGoalId] = useState(schedule ? schedule.goal_id : initial.goalId)
  const [title, setTitle] = useState(schedule?.title ?? '')
  const [day, setDay] = useState(schedule ? schedule.start_at.slice(0, 10) : initial.day)
  const [searchFrom, setSearchFrom] = useState(day)
  const [start, setStart] = useState(schedule ? schedule.start_at.slice(11, 16) : initial.start)
  const [end, setEnd] = useState(schedule ? schedule.end_at.slice(11, 16) : toInputClock(initial.end))
  const [isCompleted, setIsCompleted] = useState(schedule?.is_completed ?? false)
  const [available, setAvailable] = useState([])
  const [unmet, setUnmet] = useState(null)
  const [error, setError] = useState('')

  const hasCondition = goals.find((g) => g.goal_id === goalId)?.required_condition != null

  // 다시 계획할 때 옮길 곳을 바로 고를 수 있도록 2주 동안 가능한 시간을 보여 준다.
  useEffect(() => {
    if (!hasCondition || !searchFrom) return undefined
    let ignore = false
    api.get(`/timetable/available-times?goal_id=${goalId}&start_date=${searchFrom}&end_date=${addDays(searchFrom, SEARCH_DAYS - 1)}`)
      .then((ranges) => !ignore && setAvailable(ranges))
      .catch((e) => !ignore && setError(e.message))
    return () => { ignore = true }
  }, [goalId, searchFrom, hasCondition])

  const edit = (setter) => (value) => {
    setter(value)
    setUnmet(null)
    setError('')
  }

  async function save(event, allow_unmet = false) {
    event.preventDefault()
    // 종료가 시작보다 이르면 자정을 넘긴 일정이다.
    const endDay = end <= start ? addDays(day, 1) : day
    const body = {
      goal_id: goalId,
      title: goalId ? null : title,
      start_at: toDateTime(day, start),
      end_at: toDateTime(endDay, end),
      is_completed: isCompleted,
      allow_unmet,
    }
    try {
      await (schedule ? api.put(`/schedules/${schedule.schedule_id}`, body) : api.post('/schedules', body))
      onSaved()
    } catch (e) {
      if (e.detail?.code === 'CONDITION_UNMET') setUnmet(e.detail.unmet)
      else setError(e.message)
    }
  }

  async function remove() {
    try {
      await api.delete(`/schedules/${schedule.schedule_id}`)
      onSaved()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <Dialog title={schedule ? '일정 수정' : '일정 추가'} onClose={onClose}>
      <form onSubmit={save}>
        {schedule?.unmet.length > 0 && !unmet && (
          <div className="notice">
            <p>지금 시간표에서는 필요한 조건이 부족해요.</p>
            <UnmetList unmet={schedule.unmet} />
          </div>
        )}
        <label className="field">
          <span>목표</span>
          <select
            value={goalId ?? ''}
            onChange={(e) => edit(setGoalId)(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">목표 없음</option>
            {goals.map((g) => <option key={g.goal_id} value={g.goal_id}>{g.title}</option>)}
          </select>
        </label>
        {!goalId && (
          <label className="field">
            <span>제목</span>
            <input
              value={title}
              required
              maxLength={200}
              placeholder="예: 동아리 회의"
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
        )}
        <div className="row">
          <label className="field">
            <span>날짜</span>
            <input
              type="date"
              value={day}
              required
              onChange={(e) => {
                edit(setDay)(e.target.value)
                setSearchFrom(e.target.value)
              }}
            />
          </label>
          <label className="field">
            <span>시작</span>
            <input type="time" value={start} required onChange={(e) => edit(setStart)(e.target.value)} />
          </label>
          <label className="field">
            <span>종료{end <= start && end !== '00:00' && ' (다음 날)'}</span>
            <input type="time" value={end} required onChange={(e) => edit(setEnd)(e.target.value)} />
          </label>
        </div>

        {hasCondition && (
          <div className="field">
            <span>가능한 시간</span>
            {available.length === 0 && <small className="hint">이 날부터 2주 동안 가능한 시간이 없어요.</small>}
            <div className="suggestions">
              {available.map((range) => (
                <button
                  key={range.date + range.start_time}
                  type="button"
                  onClick={() => {
                    edit(setDay)(range.date)
                    setStart(range.start_time)
                    setEnd(toInputClock(clampEnd(range.start_time, range.end_time)))
                  }}
                >
                  {formatDay(range.date)} <b>{range.start_time}~{range.end_time}</b>
                </button>
              ))}
            </div>
          </div>
        )}
        {schedule && (
          <label className="check">
            <input type="checkbox" checked={isCompleted} onChange={(e) => setIsCompleted(e.target.checked)} />
            완료
          </label>
        )}

        {unmet && (
          <div className="notice" role="alert">
            <p>필요한 조건이 부족한 시간이 있어요. 그래도 저장할까요?</p>
            <UnmetList unmet={unmet} />
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <footer className="dialog-footer">
          {schedule && <button type="button" className="danger" onClick={remove}>삭제</button>}
          {unmet
            ? <button type="button" className="warning" onClick={(e) => save(e, true)}>그래도 저장</button>
            : <button type="submit" className="primary">저장</button>}
        </footer>
      </form>
    </Dialog>
  )
}
