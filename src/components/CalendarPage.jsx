import { useEffect, useState } from 'react'
import { api } from '../api'
import { getFamily } from '../goals'
import {
  addDays, addMonths, formatDay, getMonthDays, getSegment, getWeek, toClock, toKey, toMinutes,
} from '../time'
import GoalForm from './GoalForm'
import GoalPanel from './GoalPanel'
import MonthView from './MonthView'
import ScheduleDialog from './ScheduleDialog'
import WeekView from './WeekView'

export default function CalendarPage({ data, reload }) {
  const { goals, categories, conditions, environments } = data
  const [selectedId, setSelectedId] = useState(null)
  const [shownIds, setShownIds] = useState([])
  const [view, setView] = useState('month')
  const [cursor, setCursor] = useState(toKey(new Date()))
  const [calendar, setCalendar] = useState({ schedules: [], available: [], timetable: [] })
  const [version, setVersion] = useState(0)
  const [goalForm, setGoalForm] = useState(null)
  const [scheduleForm, setScheduleForm] = useState(null)
  const [error, setError] = useState('')

  const days = view === 'month' ? getMonthDays(cursor) : getWeek(cursor)
  const range = `start_date=${days[0]}&end_date=${days.at(-1)}`
  const goal = goals.find((g) => g.goal_id === selectedId)
  const highlighted = [...shownIds, ...(goal ? getFamily(goals, goal).map((g) => g.goal_id) : [])]

  useEffect(() => {
    let ignore = false
    Promise.all([
      api.get(`/schedules?${range}`),
      selectedId ? api.get(`/timetable/available-times?goal_id=${selectedId}&${range}`) : [],
      api.get(`/timetable?${range}`),
    ]).then(([schedules, available, timetable]) => {
      if (ignore) return
      setCalendar({ schedules, available, timetable })
      setError('')
    }).catch((e) => !ignore && setError(e.message))
    return () => { ignore = true }
  }, [range, selectedId, version, goals])

  // 일정이 바뀌면 목표의 일정 기간도 바뀌므로 목표까지 다시 불러온다.
  async function refresh() {
    await reload()
    setVersion((v) => v + 1)
  }

  const show = (ids, isShown) =>
    setShownIds([...shownIds.filter((id) => !ids.includes(id)), ...(isShown ? ids : [])])
  const move = (step) => setCursor(view === 'month' ? addMonths(cursor, step) : addDays(cursor, step * 7))
  const getTitle = (schedule) =>
    schedule.title ?? goals.find((g) => g.goal_id === schedule.goal_id)?.title ?? ''

  // 체크한 목표와 지금 계획 중인 목표의 일정은 또렷하게, 나머지는 흐리게 보인다. 고른 것이 없으면 모두 또렷하다.
  const schedules = calendar.schedules.map((schedule) => ({
    ...schedule,
    className: [
      highlighted.length > 0 && !highlighted.includes(schedule.goal_id) && 'dimmed',
      schedule.is_completed && 'completed',
      schedule.unmet.length > 0 && 'unmet',
    ].filter(Boolean).join(' '),
  }))

  const openNew = (day, start, end) => {
    const from = start ?? '18:00'
    setScheduleForm({
      initial: { goalId: selectedId, day, start: from, end: end ?? getDefaultEnd(day, from) },
    })
  }

  function getDefaultEnd(day, start) {
    const found = calendar.available.find((r) => r.date === day && r.start_time === start)
    return toClock(Math.min(toMinutes(start) + 60, found ? toMinutes(found.end_time) : 1440))
  }

  function openSchedule(schedule) {
    if (schedule.goal_id) setSelectedId(schedule.goal_id)
    setScheduleForm({ schedule })
  }

  async function toggle(target) {
    try {
      await api.put(`/goals/${target.goal_id}`, {
        title: target.title,
        parent_goal_id: target.parent_goal_id,
        attribute_values: target.attribute_values,
        required_condition: target.required_condition,
        is_completed: !target.is_completed,
      })
      await reload()
    } catch (e) {
      setError(e.message)
    }
  }

  const renderDay = (day) => [
    ...calendar.timetable.filter((b) => b.date === day).map((b) => ({
      key: `env-${b.start_time}`,
      start: toMinutes(b.start_time),
      end: toMinutes(b.end_time),
      className: 'environment',
      content: environments.find((e) => e.environment_id === b.environment_id)?.name,
    })),
    ...calendar.available.filter((r) => r.date === day).map((r) => ({
      key: `free-${r.start_time}`,
      start: toMinutes(r.start_time),
      end: toMinutes(r.end_time),
      className: 'free',
    })),
    ...schedules.flatMap((schedule) => {
      const segment = getSegment(schedule, day)
      return segment ? [{
        key: schedule.schedule_id,
        ...segment,
        className: `event ${schedule.className}`,
        label: getTitle(schedule),
        content: <>{schedule.unmet.length > 0 && '⚠ '}{getTitle(schedule)}</>,
        onClick: () => openSchedule(schedule),
      }] : []
    }),
  ]

  const conditionNames = goal?.required_condition?.args
    .map((arg) => conditions.find((c) => c.condition_id === arg.condition_id)?.name).join(', ')

  return (
    <main className="page">
      <GoalPanel
        {...{ goals, categories, selectedId, shownIds }}
        onSelect={setSelectedId}
        onShow={show}
        onAdd={() => setGoalForm({ parentId: null })}
        onAddChild={(parent) => setGoalForm({ parentId: parent.goal_id })}
        onEdit={(target) => setGoalForm({ goal: target })}
        onToggle={toggle}
      />
      <section className="calendar">
        <header className="toolbar">
          <h1>{view === 'month'
            ? `${Number(cursor.slice(0, 4))}년 ${Number(cursor.slice(5, 7))}월`
            : `${formatDay(days[0])} ~ ${formatDay(days[6])}`}</h1>
          <div className="row">
            <button type="button" aria-label="이전" onClick={() => move(-1)}>‹</button>
            <button type="button" onClick={() => setCursor(toKey(new Date()))}>오늘</button>
            <button type="button" aria-label="다음" onClick={() => move(1)}>›</button>
          </div>
          <div className="segmented" role="group" aria-label="표시 형식">
            <button type="button" aria-pressed={view === 'month'} onClick={() => setView('month')}>한 달</button>
            <button type="button" aria-pressed={view === 'week'} onClick={() => setView('week')}>한 주</button>
          </div>
        </header>
        <p className="guide">
          {goal
            ? <><b>{goal.title}</b> {conditionNames
              ? <>
                필요한 조건: {conditionNames}.{' '}
                {calendar.available.length
                  ? <><span className="legend" /> 가능한 시간을 눌러 일정을 잡으세요.</>
                  : '이 기간에는 가능한 시간이 없어요. 시간표를 확인해 주세요.'}
              </>
              : '필요한 조건이 없어 언제든 할 수 있어요.'}</>
            : '목표 이름을 누르면 할 수 있는 시간이 달력에 표시됩니다.'}
        </p>
        {error && <p className="error" role="alert">{error}</p>}
        {view === 'month' ? (
          <MonthView
            days={days}
            month={cursor.slice(0, 7)}
            available={calendar.available}
            schedules={schedules}
            getTitle={getTitle}
            onSelectRange={openNew}
            onSelectSchedule={openSchedule}
          />
        ) : (
          <WeekView days={days} renderDay={renderDay} onSelectRange={openNew} />
        )}
      </section>

      {goalForm && (
        <GoalForm
          {...goalForm}
          data={data}
          reload={reload}
          onClose={() => setGoalForm(null)}
          onSaved={async (id) => {
            await reload()
            setSelectedId(id)
            setGoalForm(null)
          }}
        />
      )}
      {scheduleForm && (
        <ScheduleDialog
          {...scheduleForm}
          goals={goals}
          onClose={() => setScheduleForm(null)}
          onSaved={() => {
            setScheduleForm(null)
            refresh()
          }}
        />
      )}
    </main>
  )
}
