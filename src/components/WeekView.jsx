import { useEffect, useRef, useState } from 'react'
import { WEEKDAYS, getWeekday, parseKey, toClock, toKey } from '../time'

const HOUR_HEIGHT = 44
const SNAP = 30
const HOURS = Array.from({ length: 24 }, (_, hour) => hour)

// lane은 [몇 번째, 전체 칸 수]. 시간이 겹치는 일정을 옆으로 나란히 놓는다.
const position = (start, end, lane) => ({
  top: (start / 60) * HOUR_HEIGHT,
  height: ((end - start) / 60) * HOUR_HEIGHT - (lane ? 6 : 0),
  ...(lane && { '--lane': lane[0], '--lanes': lane[1] }),
})

// 세로 시간축의 한 주 화면. renderDay는 { start, end, key, className, color, content, lane, onClick } 목록을 돌려준다.
export default function WeekView({ className = '', days, renderDay, onSelectRange }) {
  const scroller = useRef(null)
  const [drag, setDrag] = useState(null)
  const today = toKey(new Date())

  useEffect(() => {
    scroller.current.scrollTop = 8 * HOUR_HEIGHT
  }, [])

  const getMinute = (event) => {
    const { top } = event.currentTarget.getBoundingClientRect()
    return Math.min(1440, Math.max(0, ((event.clientY - top) / HOUR_HEIGHT) * 60))
  }

  function startDrag(event, day) {
    if (event.button !== 0 || event.target.closest('button')) return
    const anchor = Math.min(1440 - SNAP, Math.floor(getMinute(event) / SNAP) * SNAP)
    if (event.pointerType === 'mouse') event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ day, anchor, start: anchor, end: anchor + SNAP, moved: false })
  }

  function moveDrag(event) {
    if (!drag || event.pointerType !== 'mouse') return
    const current = Math.floor(Math.min(1439, getMinute(event)) / SNAP) * SNAP
    setDrag({
      ...drag,
      start: Math.min(drag.anchor, current),
      end: Math.max(drag.anchor, current) + SNAP,
      moved: drag.moved || current !== drag.anchor,
    })
  }

  function endDrag() {
    if (!drag) return
    // 끌지 않고 누르기만 하면 한 시간을 고른 것으로 본다.
    const end = drag.moved ? drag.end : Math.min(1440, drag.start + 60)
    setDrag(null)
    onSelectRange(drag.day, toClock(drag.start), toClock(end))
  }

  return (
    <div className={`week ${className}`} ref={scroller}>
      <div className="week-head">
        <span />
        {days.map((day) => (
          <span key={day} className={day === today ? 'today' : ''}>
            {WEEKDAYS[getWeekday(day)]} <b>{parseKey(day).getDate()}</b>
          </span>
        ))}
      </div>
      <div className="week-body" style={{ height: 24 * HOUR_HEIGHT, '--hour': `${HOUR_HEIGHT}px` }}>
        <div className="week-hours">
          {HOURS.slice(1).map((hour) => <span key={hour} style={{ top: hour * HOUR_HEIGHT }}>{hour}:00</span>)}
        </div>
        {days.map((day) => (
          <div
            key={day}
            className="week-day"
            onPointerDown={(e) => startDrag(e, day)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={() => setDrag(null)}
          >
            {renderDay(day).map(({ key, start, end, className, color, content, label, lane, onClick }) => {
              const props = { className: `block ${className}`, style: { ...position(start, end, lane), '--color': color }, title: label }
              return onClick
                ? <button key={key} type="button" {...props} onClick={onClick}>{content}</button>
                : <div key={key} {...props}>{content}</div>
            })}
            {drag?.day === day && (
              <div className="block dragging" style={position(drag.start, drag.end)}>
                {toClock(drag.start)}~{toClock(drag.end)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
