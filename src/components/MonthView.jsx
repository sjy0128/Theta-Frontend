import { getColor } from '../goals'
import { WEEKDAYS, getSegment, parseKey, toClock, toKey } from '../time'

// 좁은 칸에 목표 이름까지 보이도록 정각은 시만 적는다.
const shorten = (clock) => clock.replace(/^0/, '').replace(':00', '')

export default function MonthView({
  days, month, available, schedules, getTitle, getRangeTitle, onSelectDay, onSelectRange, onSelectSchedule,
}) {
  const today = toKey(new Date())

  return (
    <div className="month">
      {WEEKDAYS.map((name) => <span key={name} className="month-head">{name}</span>)}
      {days.map((day) => {
        const ranges = available.filter((range) => range.date === day)
        return (
          <div
            key={day}
            className={[
              'month-day',
              day.slice(0, 7) !== month && 'outside',
              day === today && 'today',
              ranges.length > 0 && 'available',
            ].filter(Boolean).join(' ')}
          >
            <button
              type="button"
              className="day-number"
              aria-label={`${day}에 일정 추가`}
              onClick={() => onSelectDay(day)}
            >{parseKey(day).getDate()}</button>
            {schedules.map((schedule) => {
              const segment = getSegment(schedule, day)
              return segment && (
                <button
                  key={schedule.schedule_id}
                  type="button"
                  className={`event ${schedule.className}`}
                  style={{ '--color': getColor(schedule.goal_id) }}
                  title={getTitle(schedule)}
                  onClick={() => onSelectSchedule(schedule)}
                >
                  {schedule.unmet.length > 0 && <span aria-label="조건 부족">⚠ </span>}
                  <span className="event-time">{toClock(segment.start)} </span>{getTitle(schedule)}
                </button>
              )
            })}
            {ranges.map((range) => {
              const time = range.start_time === '00:00' && range.end_time === '24:00'
                ? '종일' : `${shorten(range.start_time)}~${shorten(range.end_time)}시`
              const text = `${time} ${getRangeTitle(range)}`.trim()
              return (
                <button
                  key={`${range.goal_id}-${range.start_time}`}
                  type="button"
                  className="range"
                  style={{ '--color': getColor(range.goal_id) }}
                  title={text}
                  onClick={() => onSelectRange(range)}
                >{text}</button>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
