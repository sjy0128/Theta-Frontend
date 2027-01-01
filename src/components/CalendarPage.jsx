import { useEffect, useState } from 'react'
import { api } from '../api'
import { getColor, getFamily, getPeriod } from '../goals'
import {
  addDays, addMonths, assignLanes, formatDay, formatRange, getMonthDays, getSegment, getWeek, toClock, toKey, toMinutes,
} from '../time'
import GoalForm from './GoalForm'
import GoalPanel from './GoalPanel'
import Icon from './Icon'
import MonthView from './MonthView'
import ScheduleDialog from './ScheduleDialog'
import Summary from './Summary'
import WeekView from './WeekView'

// 서버는 한 번에 62일까지만 조회하므로 긴 기간은 나누어 부른다.
async function getSchedules(start, end) {
  const requests = []
  for (let day = start; day <= end; day = addDays(day, 62)) {
    const last = addDays(day, 61)
    requests.push(api.get(`/schedules?start_date=${day}&end_date=${last < end ? last : end}`))
  }
  const found = (await Promise.all(requests)).flat()
  return [...new Map(found.map((s) => [s.schedule_id, s])).values()]
}

export default function CalendarPage({ data, reload }) {
  const { goals, categories, conditions, environments } = data
  const [selectedIds, setSelectedIds] = useState([])
  const [picked, setPicked] = useState([]) // 묶어서 처리하려고 선택한 일정
  const [view, setView] = useState('month')
  const [showConditions, setShowConditions] = useState(true)
  const [cursor, setCursor] = useState(toKey(new Date()))
  const [calendar, setCalendar] = useState({ schedules: [], available: [], timetable: [] })
  const [upcoming, setUpcoming] = useState([])
  const [version, setVersion] = useState(0)
  const [goalForm, setGoalForm] = useState(null)
  const [scheduleForm, setScheduleForm] = useState(null)
  const [error, setError] = useState('')

  const days = view === 'month' ? getMonthDays(cursor) : getWeek(cursor)
  const range = `start_date=${days[0]}&end_date=${days.at(-1)}`
  // 상위 목표와 하위 목표를 함께 골랐다면 실제로 수행할 하위 목표의 시간만 찾는다.
  const planned = goals.filter((goal) => selectedIds.includes(goal.goal_id)
    && !getFamily(goals, goal).slice(1).some((child) => selectedIds.includes(child.goal_id)))
  const plannedIds = planned.map((goal) => goal.goal_id).join(',')

  useEffect(() => {
    let ignore = false
    Promise.all([
      api.get(`/schedules?${range}`),
      Promise.all(plannedIds.split(',').filter(Boolean).map(async (id) => {
        const ranges = await api.get(`/timetable/available-times?goal_id=${id}&${range}`)
        return ranges.map((r) => ({ ...r, goal_id: Number(id) }))
      })).then((results) => results.flat()),
      api.get(`/timetable?${range}`),
    ]).then(([schedules, available, timetable]) => {
      if (ignore) return
      setCalendar({ schedules, available, timetable })
      setError('')
    }).catch((e) => !ignore && setError(e.message))
    return () => { ignore = true }
  }, [range, plannedIds, version, goals])

  useEffect(() => {
    let ignore = false
    const today = toKey(new Date())
    getSchedules(today, addDays(today, 61)).then((found) => {
      const now = `${today}T${toClock(new Date().getHours() * 60 + new Date().getMinutes())}`
      if (!ignore) setUpcoming(found.filter((s) => !s.is_completed && s.end_at > now))
    }).catch((e) => !ignore && setError(e.message))
    return () => { ignore = true }
  }, [version, goals])

  // 일정이 바뀌면 목표의 일정 기간도 바뀌므로 목표까지 다시 불러온다.
  async function refresh() {
    setPicked([])
    await reload()
    setVersion((v) => v + 1)
  }

  const select = (id, isSelected) =>
    setSelectedIds([...selectedIds.filter((i) => i !== id), ...(isSelected ? [id] : [])])

  // 화면에 보이지 않는 달의 일정까지 선택한다. 이미 모두 선택된 목표를 다시 누르면 선택을 푼다.
  async function pickSchedules(goal) {
    const period = getPeriod(goals, goal)
    if (!period) return
    const goalIds = getFamily(goals, goal).map((g) => g.goal_id)
    try {
      const found = (await getSchedules(...period)).filter((s) => goalIds.includes(s.goal_id))
      const ids = found.map((s) => s.schedule_id)
      const others = picked.filter((s) => !ids.includes(s.schedule_id))
      setPicked(picked.length - others.length === ids.length ? others : [...others, ...found])
    } catch (e) {
      setError(e.message)
    }
  }

  async function runOnPicked(action) {
    try {
      await Promise.all(picked.map(action))
    } catch (e) {
      setError(e.message)
    }
    await refresh()
  }

  const completePicked = () => runOnPicked((s) => api.put(`/schedules/${s.schedule_id}`, {
    goal_id: s.goal_id, title: s.title, start_at: s.start_at, end_at: s.end_at, is_completed: true,
  }))

  function deletePicked() {
    if (window.confirm(`선택한 일정 ${picked.length}개를 삭제할까요?`)) {
      runOnPicked((s) => api.delete(`/schedules/${s.schedule_id}`))
    }
  }

  // 지금 화면에 없는 달의 일정도 선택되었음을 알 수 있도록 달마다 개수를 적는다.
  const pickedMonths = Object.entries(Object.groupBy(picked, (s) => s.start_at.slice(0, 7))).sort()
    .map(([month, list]) => `${Number(month.slice(5))}월 ${list.length}개`).join(', ')

  const move = (step) => setCursor(view === 'month' ? addMonths(cursor, step) : addDays(cursor, step * 7))
  const isInPeriod = (day) => view === 'week' || day.slice(0, 7) === cursor.slice(0, 7)
  const getGoalTitle = (id) => goals.find((g) => g.goal_id === id)?.title ?? ''
  const getTitle = (schedule) => schedule.title ?? getGoalTitle(schedule.goal_id)
  // 여러 목표를 골랐을 때만 어느 목표의 시간인지 적는다.
  const getRangeTitle = (r) => (planned.length > 1 ? getGoalTitle(r.goal_id) : '')

  // 모든 일정을 표시하되 체크한 목표의 일정만 또렷하게 보인다. 체크한 것이 없으면 모두 또렷하다.
  const schedules = calendar.schedules.map((schedule) => ({
    ...schedule,
    className: [
      selectedIds.length > 0 && !selectedIds.includes(schedule.goal_id) && 'dimmed',
      schedule.is_completed && 'completed',
      schedule.unmet.length > 0 && 'unmet',
      picked.some((s) => s.schedule_id === schedule.schedule_id) && 'picked',
    ].filter(Boolean).join(' '),
  }))

  const openSchedule = (schedule) => setScheduleForm({ schedule })
  const openRange = (day, start, end) => setScheduleForm({
    initial: { goalId: planned[0]?.goal_id ?? null, day, start, end },
  })
  const openAvailable = (r) => setScheduleForm({
    initial: {
      goalId: r.goal_id,
      day: r.date,
      start: r.start_time,
      end: toClock(Math.min(toMinutes(r.start_time) + 60, toMinutes(r.end_time))),
    },
  })
  function openDay(day) {
    const first = calendar.available.find((r) => r.date === day)
    if (first) openAvailable(first)
    else openRange(day, '18:00', '19:00')
  }

  // 배경에는 시간표의 환경과 조건을, 그 안쪽에는 일정을 블록으로 놓는다.
  const renderDay = (day) => [
    ...(showConditions ? calendar.timetable : []).filter((b) => b.date === day).map((b) => {
      const environment = environments.find((e) => e.environment_id === b.environment_id)
      return {
        key: `env-${b.start_time}`,
        start: toMinutes(b.start_time),
        end: toMinutes(b.end_time),
        className: 'environment',
        content: environment && (
          <><b>{environment.name}</b>{environment.conditions.map((c) => <span key={c.condition_id}>{c.name}</span>)}</>
        ),
      }
    }),
    ...(showConditions ? calendar.available : []).filter((r) => r.date === day).map((r) => ({
      key: `free-${r.goal_id}-${r.start_time}`,
      start: toMinutes(r.start_time),
      end: toMinutes(r.end_time),
      className: 'free',
    })),
    ...assignLanes(schedules.flatMap((schedule) => {
      const segment = getSegment(schedule, day)
      return segment ? [{
        key: schedule.schedule_id,
        ...segment,
        className: `event ${schedule.className}`,
        color: getColor(schedule.goal_id),
        label: `${formatRange(schedule.start_at, schedule.end_at)} ${getTitle(schedule)}`,
        content: (
          <>
            <b>{schedule.unmet.length > 0 && '⚠ '}{getTitle(schedule)}</b>
            <span>{schedule.start_at.slice(11, 16)}~<wbr />{schedule.end_at.slice(11, 16)}</span>
          </>
        ),
        onClick: () => openSchedule(schedule),
      }] : []
    })),
  ]

  const getConditionNames = (goal) => goal.required_condition?.args
    .map((arg) => conditions.find((c) => c.condition_id === arg.condition_id)?.name).join(', ')

  return (
    <main className="page">
      <GoalPanel
        {...{ goals, categories, selectedIds }}
        onSelect={select}
        onSelectSchedules={pickSchedules}
        onAdd={() => setGoalForm({ parentId: null })}
        onEdit={(target) => setGoalForm({ goal: target })}
      />
      <section className="calendar">
        <header className="page-header">
          <div>
            <h1>달력</h1>
            <p>목표에 맞는 시간을 찾아 일정을 잡으세요</p>
          </div>
          <button type="button" className="primary" onClick={() => openDay(toKey(new Date()))}>
            <Icon name="plus" />일정 추가
          </button>
        </header>
        <Summary
          periodName={view === 'month' ? `${Number(cursor.slice(5, 7))}월` : '이 주'}
          upcoming={upcoming}
          schedules={calendar.schedules.filter((s) => isInPeriod(s.start_at))}
          available={calendar.available.filter((r) => isInPeriod(r.date))}
          {...{ planned, getTitle, getConditionNames }}
          onOpen={openSchedule}
        />
        {picked.length > 0 && (
          <div className="picked-bar" role="status">
            <b>일정 {picked.length}개 선택됨</b>
            <span>{pickedMonths}</span>
            <button type="button" onClick={completePicked}>완료</button>
            <button type="button" onClick={deletePicked}>삭제</button>
            <button type="button" onClick={() => setPicked([])}>선택 해제</button>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="card board">
          <header className="toolbar">
            <h2>{view === 'month'
              ? `${Number(cursor.slice(0, 4))}년 ${Number(cursor.slice(5, 7))}월`
              : `${formatDay(days[0])} ~ ${formatDay(days[6])}`}</h2>
            <div className="stepper">
              <button type="button" aria-label="이전" onClick={() => move(-1)}><Icon name="left" /></button>
              <button type="button" onClick={() => setCursor(toKey(new Date()))}>오늘</button>
              <button type="button" aria-label="다음" onClick={() => move(1)}><Icon name="right" /></button>
            </div>
            <label className="check show-conditions">
              <input type="checkbox" checked={showConditions} onChange={(e) => setShowConditions(e.target.checked)} />
              조건 표시
            </label>
            <div className="segmented" role="group" aria-label="표시 형식">
              <button type="button" aria-pressed={view === 'month'} onClick={() => setView('month')}>한 달</button>
              <button type="button" aria-pressed={view === 'week'} onClick={() => setView('week')}>한 주</button>
            </div>
          </header>
          {view === 'month' ? (
            <MonthView
              days={days}
              month={cursor.slice(0, 7)}
              available={showConditions ? calendar.available : []}
              schedules={schedules}
              getTitle={getTitle}
              getRangeTitle={getRangeTitle}
              onSelectDay={openDay}
              onSelectRange={openAvailable}
              onSelectSchedule={openSchedule}
            />
          ) : (
            <WeekView className={showConditions ? 'with-conditions' : ''} days={days} renderDay={renderDay} onSelectRange={openRange} />
          )}
        </div>
      </section>

      {goalForm && (
        <GoalForm
          key={goalForm.goal?.goal_id ?? `new-${goalForm.parentId}`}
          {...goalForm}
          data={data}
          reload={reload}
          onClose={() => setGoalForm(null)}
          onAddChild={(parentId) => setGoalForm({ parentId })}
          onSaved={async (id) => {
            await reload()
            if (!goalForm.goal) select(id, true)
            else if (!id) select(goalForm.goal.goal_id, false)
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
