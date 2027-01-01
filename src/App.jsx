import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import CalendarPage from './components/CalendarPage'
import Icon from './components/Icon'
import TimetablePage from './components/TimetablePage'

async function fetchData() {
  const [goals, categories, conditions, environments] = await Promise.all(
    ['/goals', '/categories', '/conditions', '/environments'].map(api.get),
  )
  return { goals, categories, conditions, environments }
}

function App() {
  const [page, setPage] = useState('calendar')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const reload = useCallback(async () => setData(await fetchData()), [])

  useEffect(() => {
    fetchData().then(setData).catch((e) => setError(e.message))
  }, [])

  const Page = page === 'calendar' ? CalendarPage : TimetablePage

  return (
    <>
      <header className="app-header">
        <span className="logo"><span className="symbol">θ</span>Theta</span>
        <nav>
          <button type="button" aria-pressed={page === 'calendar'} onClick={() => setPage('calendar')}>
            <Icon name="calendar" />
            달력
          </button>
          <button type="button" aria-pressed={page === 'timetable'} onClick={() => setPage('timetable')}>
            <Icon name="clock" />
            시간표
          </button>
        </nav>
      </header>
      {error && <p className="error load-error" role="alert">{error}</p>}
      {data && <Page data={data} reload={reload} />}
    </>
  )
}

export default App
