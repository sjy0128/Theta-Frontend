import { getColor } from '../goals'
import { addDays, formatDay, formatRange, toKey, toMinutes } from '../time'
import Icon from './Icon'

function getDayText(day) {
  const today = toKey(new Date())
  if (day <= today) return '오늘'
  let count = 1
  while (addDays(today, count) < day) count += 1
  return count === 1 ? '내일' : `${count}일 뒤`
}

function formatHours(ranges) {
  const minutes = ranges.reduce((sum, r) => sum + toMinutes(r.end_time) - toMinutes(r.start_time), 0)
  return `${Math.round(minutes / 6) / 10}시간`
}

// 달력 위의 요약. upcoming은 오늘부터 남은 일정, schedules와 available은 지금 보는 기간의 것이다.
export default function Summary({ periodName, upcoming, schedules, available, planned, getTitle, getConditionNames, onOpen }) {
  const next = upcoming[0]
  const unmet = upcoming.filter((s) => s.unmet.length > 0)
  const done = schedules.filter((s) => s.is_completed).length

  return (
    <div className="summary">
      <article className="card next">
        <header><span className="pill">다음 일정</span>{next && <span>{getDayText(next.start_at.slice(0, 10))}</span>}</header>
        {next ? (
          <>
            <strong>{getTitle(next)}</strong>
            <footer>
              <span>{formatDay(next.start_at.slice(0, 10))} {formatRange(next.start_at, next.end_at)}</span>
              <button type="button" onClick={() => onOpen(next)}>열기</button>
            </footer>
          </>
        ) : <strong>잡아 둔 일정이 없어요</strong>}
      </article>

      <article className="card">
        <header><span>{periodName}에 할 수 있는 시간</span><Icon name="clock" /></header>
        {planned.length === 0 && <p>왼쪽에서 목표를 체크하면 알려 드려요.</p>}
        <ul>
          {planned.slice(0, 3).map((goal) => (
            <li key={goal.goal_id} style={{ '--color': getColor(goal.goal_id) }}>
              <i /><span title={getConditionNames(goal) ?? '조건 없음'}>{goal.title}</span>
              <b>{formatHours(available.filter((r) => r.goal_id === goal.goal_id))}</b>
            </li>
          ))}
        </ul>
        {planned.length > 3 && <small>외 {planned.length - 3}개</small>}
      </article>

      <article className="card">
        <header><span>{periodName} 진행</span><Icon name="check" /></header>
        <p className="figure"><b>{done}</b> / {schedules.length}개 완료</p>
        <div className="ticks"><div style={{ width: `${schedules.length ? (done / schedules.length) * 100 : 0}%` }} /></div>
      </article>

      <article className="card">
        <header><span>조건이 부족한 일정</span><Icon name="alert" /></header>
        <p className="figure"><b>{unmet.length}</b>개</p>
        {unmet.length > 0
          ? <button type="button" className="link" onClick={() => onOpen(unmet[0])}>{getTitle(unmet[0])} 확인하기</button>
          : <p>모두 조건에 맞는 시간이에요.</p>}
      </article>
    </div>
  )
}
