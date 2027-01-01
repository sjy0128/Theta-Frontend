export const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일']

const pad = (n) => String(n).padStart(2, '0')

export const toKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export function parseKey(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(key, days) {
  const date = parseKey(key)
  date.setDate(date.getDate() + days)
  return toKey(date)
}

// 0=월요일 ~ 6=일요일. 서버의 weekday와 같다.
export const getWeekday = (key) => (parseKey(key).getDay() + 6) % 7

export const getWeek = (key) => {
  const monday = addDays(key, -getWeekday(key))
  return WEEKDAYS.map((_, i) => addDays(monday, i))
}

export function getMonthDays(key) {
  const first = `${key.slice(0, 7)}-01`
  const start = getWeek(first)[0]
  const days = []
  for (let day = start; day < first || day.slice(0, 7) === key.slice(0, 7); day = addDays(day, 7)) {
    days.push(...getWeek(day))
  }
  return days
}

export function addMonths(key, months) {
  const date = parseKey(key)
  return toKey(new Date(date.getFullYear(), date.getMonth() + months, 1))
}

export function formatDay(key) {
  const date = parseKey(key)
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[getWeekday(key)]})`
}

export const formatShortDay = (key) => `${Number(key.slice(5, 7))}.${Number(key.slice(8, 10))}`

export const toMinutes = (clock) => {
  const [hour, minute] = clock.split(':').map(Number)
  return hour * 60 + minute
}
export const toClock = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`

// 시간 입력란은 24:00을 표시하지 못하므로 종료 시각의 00:00을 하루의 끝으로 본다.
export const toInputClock = (clock) => (clock === '24:00' ? '00:00' : clock)
export const toEndClock = (clock) => (clock === '00:00' ? '24:00' : clock)

export const toDateTime = (day, clock) =>
  clock === '24:00' ? `${addDays(day, 1)}T00:00:00` : `${day}T${clock}:00`

export const formatRange = (start, end) => `${start.slice(11, 16)}~${end.slice(11, 16)}`

// 자정을 넘는 일정을 날짜별 구간으로 나눈다.
export function getSegment(schedule, day) {
  const start = schedule.start_at.slice(0, 10)
  const end = schedule.end_at.slice(0, 10)
  if (day < start || day > end || (day === end && start !== end && schedule.end_at.slice(11, 16) === '00:00')) {
    return null
  }
  return {
    start: day === start ? toMinutes(schedule.start_at.slice(11, 16)) : 0,
    end: day === end ? toMinutes(schedule.end_at.slice(11, 16)) : 1440,
  }
}

// 겹치는 구간끼리 묶어 각 구간에 lane [몇 번째, 전체 칸 수]를 붙인다.
export function assignLanes(items) {
  const result = []
  let group = []
  let groupEnd = 0
  const closeGroup = () => {
    const count = Math.max(0, ...group.map((item) => item.index + 1))
    result.push(...group.map(({ index, ...item }) => ({ ...item, lane: [index, count] })))
    group = []
  }
  for (const item of [...items].sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (group.length && item.start >= groupEnd) closeGroup()
    const used = group.filter((other) => other.end > item.start).map((other) => other.index)
    let index = 0
    while (used.includes(index)) index += 1
    groupEnd = group.length ? Math.max(groupEnd, item.end) : item.end
    group.push({ ...item, index })
  }
  closeGroup()
  return result
}
