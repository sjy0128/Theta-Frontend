import { useEffect, useState } from 'react'
import { api } from '../api'
import { addDays, formatDay, getWeek, getWeekday, toKey, toMinutes } from '../time'
import EnvironmentPanel from './EnvironmentPanel'
import Icon from './Icon'
import ImpactDialog from './ImpactDialog'
import SlotDialog from './SlotDialog'
import WeekView from './WeekView'

export default function TimetablePage({ data, reload }) {
  const { environments, conditions } = data
  const [cursor, setCursor] = useState(toKey(new Date()))
  const [timetable, setTimetable] = useState({ blocks: [], weekly: [], exceptions: [] })
  const [version, setVersion] = useState(0)
  const [slot, setSlot] = useState(null)
  const [impact, setImpact] = useState(null)
  const [error, setError] = useState('')

  const days = getWeek(cursor)
  const range = `start_date=${days[0]}&end_date=${days[6]}`

  useEffect(() => {
    let ignore = false
    Promise.all([
      api.get(`/timetable?${range}`),
      api.get('/timetable/weekly'),
      api.get(`/timetable/exceptions?${range}`),
    ]).then(([blocks, weekly, exceptions]) => {
      if (ignore) return
      setTimetable({ blocks, weekly, exceptions })
      setError('')
    }).catch((e) => !ignore && setError(e.message))
    return () => { ignore = true }
  }, [range, version])

  async function refresh() {
    await reload()
    setVersion((v) => v + 1)
  }

  // 걸리는 일정이 있으면 먼저 처리 방법을 묻고, 고른 방법으로 같은 요청을 다시 보낸다.
  async function save(action) {
    try {
      await action('')
    } catch (e) {
      if (e.detail?.code !== 'SCHEDULES_AFFECTED') throw e
      setImpact({ schedules: e.detail.schedules, action })
      return
    }
    await refresh()
  }

  async function resolveImpact(choice) {
    try {
      await impact.action(`?schedule_action=${choice}`)
      await refresh()
    } catch (e) {
      setError(e.message)
    }
    setImpact(null)
  }

  const contains = (row, block) => row.start_time <= block.start_time && row.end_time >= block.end_time

  const renderDay = (day) => timetable.blocks.filter((b) => b.date === day).map((block) => {
    const name = environments.find((e) => e.environment_id === block.environment_id)?.name
    return {
      key: block.start_time,
      start: toMinutes(block.start_time),
      end: toMinutes(block.end_time),
      className: `slot ${block.is_exception ? 'exception' : ''}`,
      label: `${name} ${block.start_time}~${block.end_time}`,
      content: <>{name}{block.is_exception && <small>이날만</small>}</>,
      onClick: () => setSlot({
        day,
        start: block.start_time,
        end: block.end_time,
        ...(block.is_exception
          ? { exception: timetable.exceptions.find((e) => e.exception_date === day && contains(e, block)) }
          : { weekly: timetable.weekly.find((w) => w.weekday === getWeekday(day) && contains(w, block)) }),
      }),
    }
  })

  return (
    <main className="page">
      <EnvironmentPanel {...{ environments, conditions, reload, save }} />
      <section className="calendar">
        <header className="page-header">
          <div>
            <h1>시간표</h1>
            <p>{environments.length
              ? '빈 시간을 끌어서 그때 어디에 있는지 채워 주세요. 매주 반복하거나 그날만 바꿀 수 있어요.'
              : '먼저 왼쪽에서 환경을 추가해 주세요.'}</p>
          </div>
        </header>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="card board">
          <header className="toolbar">
            <h2>{formatDay(days[0])} ~ {formatDay(days[6])}</h2>
            <div className="stepper">
              <button type="button" aria-label="이전 주" onClick={() => setCursor(addDays(cursor, -7))}><Icon name="left" /></button>
              <button type="button" onClick={() => setCursor(toKey(new Date()))}>오늘</button>
              <button type="button" aria-label="다음 주" onClick={() => setCursor(addDays(cursor, 7))}><Icon name="right" /></button>
            </div>
          </header>
          <WeekView
            days={days}
            renderDay={renderDay}
            onSelectRange={(day, start, end) => environments.length && setSlot({ day, start, end })}
          />
        </div>
      </section>
      {slot && <SlotDialog {...slot} environments={environments} save={save} onClose={() => setSlot(null)} />}
      {impact && (
        <ImpactDialog schedules={impact.schedules} onCancel={() => setImpact(null)} onSelect={resolveImpact} />
      )}
    </main>
  )
}
