import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  MapPin,
  Menu,
  Search,
  Sparkles,
  Ticket,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import './styles.css'

const api = async (path, options) => {
  const response = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.detail || 'Something went wrong')
  return data
}

const formatDate = value => {
  if (!value) return 'Upcoming'
  const parsed = new Date(`${value}T12:00:00`)
  return Number.isNaN(parsed.getTime())
    ? 'Upcoming'
    : new Intl.DateTimeFormat('en-IN', {
        month: 'short',
        day: 'numeric',
        weekday: 'short',
      }).format(parsed)
}

function App() {
  const [page, setPage] = useState('home')
  const [events, setEvents] = useState([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [selected, setSelected] = useState(null)
  const [registered, setRegistered] = useState([])
  const [lastRegistered, setLastRegistered] = useState(null)
  const [notice, setNotice] = useState(null)
  const [menu, setMenu] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      setEvents(await api('/events'))
    } catch {
      setNotice({
        type: 'error',
        text: 'Could not reach the API. Start the FastAPI server and try again.',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    api('/me/registrations').then(setRegistered).catch(() => {})
  }, [])

  const categories = useMemo(
    () => ['All', ...new Set(events.map(e => e.category || 'Campus'))],
    [events]
  )

  const filtered = useMemo(
    () =>
      events.filter(
        e =>
          (category === 'All' || (e.category || 'Campus') === category) &&
          `${e.title} ${e.description || ''} ${e.location || ''}`
            .toLowerCase()
            .includes(query.toLowerCase())
      ),
    [events, category, query]
  )

  const join = async event => {
    try {
      await api('/registrations', {
        method: 'POST',
        body: JSON.stringify({ event_id: event.id }),
      })
      setNotice({
        type: 'success',
        text: `You're in! ${event.title} has been added to My Registrations.`,
      })
      setLastRegistered(event)
      setSelected(null)
      await load()
      setRegistered(await api('/me/registrations'))
      setPage('registrations')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      setNotice({
        type: 'error',
        text:
          error.message === 'DUPLICATE_REGISTRATION'
            ? 'You already have a ticket for this event.'
            : error.message === 'EVENT_FULL'
              ? 'This event is now full.'
              : error.message,
      })
    }
  }

  const navigate = nextPage => {
    setPage(nextPage)
    setMenu(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="app-shell">
      <header>
        <a
          className="brand"
          href="#top"
          onClick={e => {
            e.preventDefault()
            navigate('home')
          }}
        >
          <span className="brand-mark">
            <Sparkles size={18} />
          </span>
          <span>CampusConnect</span>
        </a>

        <nav aria-label="Primary navigation">
          <button
            type="button"
            className={`nav-link ${page === 'home' ? 'active' : ''}`}
            onClick={() => navigate('home')}
          >
            Home
          </button>
          <button
            type="button"
            className={`nav-link ${page === 'explore' ? 'active' : ''}`}
            onClick={() => navigate('explore')}
          >
            Explore Events
          </button>
          <button
            type="button"
            className={`nav-link ${page === 'registrations' ? 'active' : ''}`}
            onClick={() => navigate('registrations')}
          >
            My Registrations <span className="nav-count">{registered.length}</span>
          </button>
        </nav>

        <button
          className="student-pill"
          onClick={() => setMenu(!menu)}
          aria-label="Open profile menu"
        >
          <UserCheck size={16} />
          <span className="student-email">student1@campus.edu</span>
        </button>

        {menu && (
          <div className="profile-popover">
            <strong>Student account</strong>
            <span>student1@campus.edu</span>
            <div className="mobile-nav-links">
              <button type="button" onClick={() => navigate('home')}>
                Home
              </button>
              <button type="button" onClick={() => navigate('explore')}>
                Explore Events
              </button>
              <button type="button" onClick={() => navigate('registrations')}>
                My Registrations ({registered.length})
              </button>
            </div>
          </div>
        )}
      </header>

      {notice && (
        <div className={`toast ${notice.type}`}>
          <span>
            {notice.type === 'success' ? <Check size={18} /> : <X size={18} />}
          </span>
          {notice.text}
          <button onClick={() => setNotice(null)} aria-label="Dismiss notice">
            <X size={16} />
          </button>
        </div>
      )}

      {page === 'home' && (
        <main id="top">
          <section className="hero">
            <div className="hero-copy">
              <p className="eyebrow">
                <span></span> FIND YOUR PEOPLE
              </p>
              <h1>
                Campus is happening.
                <br />
                <em>Don't miss it.</em>
              </h1>
              <p className="hero-text">
                Discover the workshops, clubs, and moments that make your university
                experience yours.
              </p>
              <button
                type="button"
                className="primary"
                onClick={() => navigate('explore')}
              >
                Explore events <ArrowRight size={18} />
              </button>
              <div className="social-proof">
                <div className="avatars">
                  <b>AR</b>
                  <b>ND</b>
                  <b>JM</b>
                  <b>+</b>
                </div>
                <span>
                  <strong>1,200+</strong> students exploring this week
                </span>
              </div>
            </div>
            <div className="hero-art">
              <div className="orb orb-one"></div>
              <div className="orb orb-two"></div>
              <div className="hero-card card-main">
                <span className="calendar-icon">
                  <CalendarDays />
                </span>
                <p>NEXT UP</p>
                <strong>AI Build Night</strong>
                <small>Thu · 5:30 PM</small>
              </div>
              <div className="hero-card card-side">
                <span>✦</span>
                <strong>Find your circle</strong>
                <small>Something new is waiting.</small>
              </div>
              <div className="scribble">
                Make memories
                <br />
                between classes <ArrowRight size={20} />
              </div>
            </div>
          </section>

          <section id="events" className="events-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">
                  <span></span> ON CAMPUS NOW
                </p>
                <h2>Find your next thing</h2>
              </div>
              <button
                className="text-link"
                onClick={() => navigate('explore')}
              >
                View all <ChevronRight size={17} />
              </button>
            </div>
            <div className="discover-tools">
              <label className="search">
                <Search size={19} />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search events, topics, or places"
                />
              </label>
              <div className="filters">
                {categories.map(item => (
                  <button
                    key={item}
                    className={category === item ? 'active' : ''}
                    onClick={() => setCategory(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            {loading ? (
              <div className="loading">Loading campus happenings…</div>
            ) : (
              <div className="event-grid">
                {filtered.map((event, i) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    index={i}
                    onSelect={() => setSelected(event)}
                  />
                ))}
              </div>
            )}
            {!loading && !filtered.length && (
              <div className="empty">
                No events match that search. Try a different keyword.
              </div>
            )}
          </section>

          <section id="my-events" className="my-events">
            <div>
              <p className="eyebrow">
                <span></span> YOUR CALENDAR
              </p>
              <h2>Saved for you</h2>
            </div>
            {registered.length ? (
              <div className="registration-list">
                {registered.map(item => (
                  <div className="registration" key={item.id}>
                    <div className="ticket-icon">
                      <Ticket size={20} />
                    </div>
                    <div>
                      <strong>{item.events?.title}</strong>
                      <span>
                        {item.events?.date
                          ? `${formatDate(item.events.date)} · ${item.events.location || 'Main Campus'}`
                          : 'Your registration is confirmed'}
                      </span>
                    </div>
                    <span className="confirmed">
                      <Check size={15} /> Confirmed
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty compact">
                Your next great campus story starts here. Pick an event above.
              </div>
            )}
          </section>
        </main>
      )}

      {page === 'explore' && (
        <ExploreEventsPage
          events={filtered}
          categories={categories}
          category={category}
          setCategory={setCategory}
          query={query}
          setQuery={setQuery}
          loading={loading}
          onSelect={setSelected}
        />
      )}

      {page === 'registrations' && (
        <MyRegistrationsPage
          registered={registered}
          lastRegistered={lastRegistered}
          events={events}
          onExplore={() => navigate('explore')}
          onSelectEvent={setSelected}
        />
      )}

      <footer>
        <a
          className="brand"
          href="#top"
          onClick={e => {
            e.preventDefault()
            navigate('home')
          }}
        >
          <span className="brand-mark">
            <Sparkles size={16} />
          </span>
          <span>CampusConnect</span>
        </a>
        <p>Made for campus life.</p>
      </footer>

      {selected && (
        <EventModal
          event={selected}
          onClose={() => setSelected(null)}
          onJoin={() => join(selected)}
        />
      )}
      <button className="floating-menu" onClick={() => setMenu(!menu)}>
        <Menu size={22} />
      </button>
    </div>
  )
}

function ExploreEventsPage({
  events,
  categories,
  category,
  setCategory,
  query,
  setQuery,
  loading,
  onSelect,
}) {
  return (
    <main className="page-container">
      <section className="explore-header">
        <p className="eyebrow">
          <span></span> DISCOVER CAMPUS
        </p>
        <h1 className="page-title">Find your next campus experience.</h1>
        <div className="discover-tools">
          <label className="search explore-search">
            <Search size={19} />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search events..."
              aria-label="Search events"
            />
          </label>
          <div className="filters" role="group" aria-label="Filter events by category">
            {categories.map(item => (
              <button
                key={item}
                type="button"
                className={category === item ? 'active' : ''}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Campus events">
        {loading ? (
          <div className="loading">Loading campus events…</div>
        ) : events.length ? (
          <div className="explore-grid">
            {events.map((event, i) => {
              const seatsLeft = event.seats_left ?? event.capacity ?? 0
              const lowSeats = seatsLeft <= 10
              return (
                <article
                  key={event.id}
                  className={`explore-card tint-${event.color || ['violet', 'coral', 'blue', 'green'][i % 4]}`}
                >
                  <div className="explore-banner">
                    <span className="art-number">0{i + 1}</span>
                    <div className="art-shape"></div>
                  </div>
                  <div className="explore-card-body">
                    <div className="explore-card-top">
                      <span className="pill-category">{event.category || 'Campus'}</span>
                      <span className={`pill-seats ${lowSeats ? 'low' : 'ok'}`}>
                        {seatsLeft} seats left
                      </span>
                    </div>
                    <h2>{event.title}</h2>
                    <div className="explore-meta">
                      <span>
                        <CalendarDays size={15} /> {formatDate(event.date)}
                      </span>
                      <span>
                        <MapPin size={15} /> {event.location || 'Main Campus'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="primary full"
                      onClick={() => onSelect(event)}
                    >
                      View Details <ArrowRight size={17} />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="empty">
            No events match that search. Try clearing filters or searching another keyword.
          </div>
        )}
      </section>
    </main>
  )
}

function MyRegistrationsPage({
  registered,
  lastRegistered,
  events,
  onExplore,
  onSelectEvent,
}) {
  const featured = lastRegistered || registered[0]?.events

  return (
    <main className="page-container narrow">
      {featured && (
        <section aria-label="Registration confirmation" className="confirm-card">
          <div className="confirm-icon">
            <CheckCircle2 size={34} />
          </div>
          <span className="status-pill" role="status">
            <span className="status-dot"></span>
            Confirmed
          </span>
          <h1>You're Registered for {featured.title}!</h1>
          <p className="confirm-text">
            Your seat is reserved for {formatDate(featured.date)} at{' '}
            {featured.time || '5:30 PM'} in {featured.location || 'Main Campus'}. A
            confirmation has been recorded for student1@campus.edu.
          </p>
          <div className="confirm-actions">
            <a href="#my-registrations-list" className="primary">
              Go to My Registrations
            </a>
            <button type="button" className="secondary-btn" onClick={onExplore}>
              Explore More Events
            </button>
          </div>
        </section>
      )}

      <section id="my-registrations-list" className="registrations-section">
        <div className="registrations-header">
          <h2>My Registrations</h2>
          <span className="count-pill">
            {registered.length} {registered.length === 1 ? 'event' : 'events'}
          </span>
        </div>

        {registered.length ? (
          <div className="registration-list">
            {registered.map(item => {
              const ev =
                item.events ||
                events.find(e => e.id === item.event_id) || {
                  id: item.event_id,
                  title: 'Registered Event',
                }
              return (
                <button
                  type="button"
                  key={item.id}
                  className="registration-card"
                  onClick={() => onSelectEvent(ev)}
                >
                  <div className="reg-info">
                    <h3>{ev.title}</h3>
                    <div className="reg-meta">
                      <span>
                        <CalendarDays size={15} /> {formatDate(ev.date)}
                      </span>
                      <span>
                        <MapPin size={15} /> {ev.location || 'Main Campus'}
                      </span>
                    </div>
                  </div>
                  <span className="confirmed">
                    <CheckCircle2 size={15} /> Registered
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="empty">
            <p>You haven't registered for any events yet.</p>
            <button type="button" className="primary" onClick={onExplore}>
              Explore Events <ArrowRight size={17} />
            </button>
          </div>
        )}
      </section>
    </main>
  )
}

function EventCard({ event, index, onSelect }) {
  return (
    <article
      className={`event-card tint-${event.color || ['violet', 'coral', 'blue', 'green'][index % 4]}`}
      onClick={onSelect}
    >
      <div className="event-art">
        <span className="art-number">0{index + 1}</span>
        <div className="art-shape"></div>
        <span className="category-pill">{event.category || 'Campus'}</span>
      </div>
      <div className="event-content">
        <p className="date">
          <CalendarDays size={15} />
          {formatDate(event.date)} · {event.time || '17:30'}
        </p>
        <h3>{event.title}</h3>
        <p className="location">
          <MapPin size={15} />
          {event.location || 'Main Campus'}
        </p>
        <div className="card-bottom">
          <span>{event.seats_left ?? event.capacity} seats left</span>
          <button aria-label={`View ${event.title}`}>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </article>
  )
}

function EventModal({ event, onClose, onJoin }) {
  return (
    <div className="overlay" onMouseDown={onClose}>
      <article className="modal" onMouseDown={e => e.stopPropagation()}>
        <button className="close" onClick={onClose}>
          <X size={20} />
        </button>
        <div className={`modal-banner tint-${event.color || 'violet'}`}>
          <span className="category-pill">{event.category || 'Campus'}</span>
          <div className="art-shape"></div>
        </div>
        <div className="modal-body">
          <p className="eyebrow">
            <span></span> CAMPUS EVENT
          </p>
          <h2>{event.title}</h2>
          <p className="description">
            {event.description || 'Campus event open for student registration.'}
          </p>
          <div className="details">
            <span>
              <CalendarDays /> {formatDate(event.date)}
            </span>
            <span>
              <Clock3 /> {event.time || '17:30'}
            </span>
            <span>
              <MapPin /> {event.location || 'Main Campus'}
            </span>
            <span>
              <Users /> {event.seats_left ?? event.capacity} of {event.capacity} seats
              available
            </span>
          </div>
          <button
            className="primary full"
            onClick={onJoin}
            disabled={event.seats_left === 0}
          >
            {event.seats_left === 0 ? 'Event full' : 'Reserve my spot'}{' '}
            <ArrowRight size={18} />
          </button>
        </div>
      </article>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
