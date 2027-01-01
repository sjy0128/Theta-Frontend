import Dialog from './Dialog'
import UnmetList from './UnmetList'

export default function ImpactDialog({ schedules, onCancel, onSelect }) {
  return (
    <Dialog title="조건이 부족해지는 일정이 있어요" onClose={onCancel}>
      <ul className="impact-list">
        {schedules.map((schedule) => (
          <li key={schedule.schedule_id}>
            <b>{schedule.title}</b>
            <UnmetList unmet={schedule.unmet} />
          </li>
        ))}
      </ul>
      <footer className="dialog-footer">
        <button type="button" className="danger" onClick={() => onSelect('delete')}>일정 모두 삭제</button>
        <button type="button" onClick={onCancel}>변경 취소</button>
        <button type="button" className="warning" onClick={() => onSelect('keep')}>일정 유지</button>
      </footer>
      <small className="hint">유지한 일정은 달력에 ⚠ 로 표시됩니다.</small>
    </Dialog>
  )
}
