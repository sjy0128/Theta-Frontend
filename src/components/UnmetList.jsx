import { formatDay, formatRange } from '../time'

export default function UnmetList({ unmet }) {
  return (
    <ul className="unmet-list">
      {unmet.map((row) => (
        <li key={row.start_at}>
          {formatDay(row.start_at.slice(0, 10))} {formatRange(row.start_at, row.end_at)}{' '}
          {row.environment
            ? <b>{row.environment}: {row.missing_conditions.join(', ')} 없음</b>
            : <b>환경이 등록되지 않아 확인할 수 없음</b>}
        </li>
      ))}
    </ul>
  )
}
