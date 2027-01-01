import { WEEKDAYS, getSegment, parseKey, toClock, toKey } from '../time'

export default function MonthView({ days, month, available, schedules, getTitle, onSelectRange, onSelectSchedule }) {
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
              onClick={() => onSelectRange(day, ranges[0]?.start_time)}
            >{parseKey(day).getDate()}</button>
            {ranges.map(({ start_time, end_time }) => (
              <button
                key={start_time}
                type="button"
                className="range"
                onClick={() => onSelectRange(day, start_time)}
              >{end_time === '24:00' && start_time === '00:00' ? '종일 가능' : `${start_time}~${end_time}`}</button>
            ))}
            {schedules.map((schedule) => {
              const segment = getSegment(schedule, day)
              return segment && (
                <button
                  key={schedule.schedule_id}
                  type="button"
                  className={`event ${schedule.className}`}
                  title={getTitle(schedule)}
                  onClick={() => onSelectSchedule(schedule)}
                >
                  {schedule.unmet.length > 0 && <span aria-label="조건 부족">⚠ </span>}
                  {toClock(segment.start)} {getTitle(schedule)}
                </button>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
