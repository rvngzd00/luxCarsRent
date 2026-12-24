import Icon from './components/Icon'
import React, { useEffect, useRef, useState } from 'react'
import { copy } from './locales/copy'
import { vehicles, examples, business, normalizeIds, toggleId, license } from './data/vehicles'
import Hero from './components/Hero'
import Editorial from './components/Editorial'
import Showroom, { Compare, Detail } from './components/Showroom'
import Booking, { Matchmaker } from './components/Booking'

function stored(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
function persist(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* In-memory state remains usable. */
  }
}
const links = [
  ['experience', 'journey'],
  ['showroom', 'garage'],
  ['details', 'design'],
  ['concierge', 'concierge'],
  ['booking', 'request'],
]
function Wordmark() {
  return (
    <a href="#experience" className="wordmark" aria-label={business.name}>
      <svg viewBox="0 0 46 32" width="42" aria-hidden="true">
        <path fill="currentColor" d="M12 2h7L8 25h27l-3 6H0zM24 2h21l-3 6H28l-4 8h14l-3 6H14z" />
      </svg>
      LUX<span>CARS</span>
      <small>.RENT</small>
    </a>
  )
}
function Header({ t, lang, setLang }) {
  const [menu, setMenu] = useState(false),
    [active, setActive] = useState('experience')
  const button = useRef(),
    header = useRef()
  useEffect(() => {
    const track = () =>
      setActive(
        links.filter(([id]) => document.getElementById(id).getBoundingClientRect().top <= 112).at(-1)?.[0] ||
          'experience',
      )
    const escape = (e) => {
      if (e.key === 'Escape' && button.current.getAttribute('aria-expanded') === 'true') {
        setMenu(false)
        button.current.focus()
      }
    }
    const outside = (e) => {
      if (!header.current.contains(e.target)) setMenu(false)
    }
    track()
    window.addEventListener('scroll', track, { passive: true })
    document.addEventListener('keydown', escape)
    document.addEventListener('pointerdown', outside)
    return () => {
      window.removeEventListener('scroll', track)
      document.removeEventListener('keydown', escape)
      document.removeEventListener('pointerdown', outside)
    }
  }, [])
  return (
    <>
      <div className="demo-strip">{t.demo}</div>
      <header
        className="header"
        ref={header}
        onClick={(e) => {
          if (e.target.closest('a')) setMenu(false)
        }}
      >
        <Wordmark />
        <div className="header-actions">
          <label className="language">
            <span className="sr-only">{t.language}</span>
            <Icon name="globe" size={16} />
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              {['lv', 'en', 'ru'].map((l) => (
                <option key={l} value={l}>
                  {l.toUpperCase()}
                </option>
              ))}
            </select>
          </label>
          <a className="header-cta" href="#booking" aria-label={t.request}>
            <span>{t.request}</span>
            <Icon name="calendar" size={18} />
          </a>
          <button
            ref={button}
            type="button"
            className="mobile-menu"
            aria-expanded={menu}
            aria-controls="primary"
            aria-label={t.menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? '×' : <i />}
          </button>
        </div>
        <nav id="primary" className={menu ? 'open' : ''} aria-label={t.menu}>
          {links.map(([id, k]) => (
            <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined}>
              {t[k]}
            </a>
          ))}
        </nav>
      </header>
    </>
  )
}
export default function App() {
  const [lang, setLang] = useState(() => {
    let l = stored('lux-lang', 'lv')
    return Object.hasOwn(copy, l) ? l : 'lv'
  })
  const [active, setActive] = useState('coupe'),
    [selected, setSelected] = useState([]),
    [saved, setSaved] = useState(() => normalizeIds(stored('lux-favs', [])))
  const [detail, setDetail] = useState(null)
  const t = copy[lang]
  const car = vehicles.find((v) => v.id === active)
  const [finishes, setFinishes] = useState({})
  const paint = finishes[active] ?? examples[active].paint
  const onFinish = (color) => setFinishes((prev) => ({ ...prev, [active]: color }))
  // Keep the native dialog in same-document history. Back closes it without leaving the stage.
  useEffect(() => {
    function sync() {
      const state = history.state?.luxDetail
      const v = vehicles.find((x) => x.id === state?.id)
      setDetail(v ? { v, paint: state.paint } : null)
    }
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])
  function openDetail(id, paint) {
    history.pushState({ luxDetail: { id, paint } }, '', location.href)
    setDetail({ v: vehicles.find((x) => x.id === id), paint })
  }
  function closeDetail() {
    if (history.state?.luxDetail) history.back()
    setDetail(null)
  }
  useEffect(() => {
    persist('lux-lang', lang)
    document.documentElement.lang = lang
    document.title = business.name + ' — ' + t.hero[0].replace('\n', ' ') + ' | ' + t.profileLabel
    for (const [selector, content] of [
      ['name=description', t.demo + ' ' + t.bookingSub],
      ['property="og:title"', document.title],
      ['property="og:description"', t.demo],
    ])
      document.querySelector('meta[' + selector + ']').content = content
  }, [lang, t])
  useEffect(() => persist('lux-favs', saved), [saved])
  const toggleCompare = (id) => setSelected((s) => toggleId(s, id))
  function book(id) {
    if (detail && history.state?.luxDetail)
      history.replaceState(null, '', location.pathname + location.search + '#booking')
    setDetail(null)
    setActive(id)
    requestAnimationFrame(() => {
      const el = document.getElementById('booking')
      el.scrollIntoView()
      el.focus({ preventScroll: true })
    })
  }
  return (
    <>
      <Header {...{ lang, setLang, t }} />
      <main>
        <Hero {...{ t, car, paint }} />
        <Showroom
          {...{ t, paint, onFinish, active, setActive, selected, saved, book, toggleCompare }}
          toggleSave={(id) => setSaved((s) => toggleId(s, id))}
          openDetail={openDetail}
        />
        <Compare {...{ t, selected, book }} toggle={toggleCompare} />
        <Editorial t={t} car={car} />
        <Matchmaker t={t} book={book} car={car} />
        <Booking {...{ t, lang }} vehicle={active} setVehicle={setActive} />
        <section className="section faq">
          <div>
            <p className="eyebrow">{t.questions}</p>
            <h2>{t.faq}</h2>
          </div>
          <div>
            {[1, 2, 3].map((i) => (
              <details key={i}>
                <summary>
                  {t['q' + i]}
                  <span>+</span>
                </summary>
                <p>{t['a' + i]}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <div>
          <Wordmark />
          <p>{t.footer}</p>
          <p className="credits">
            {t.credits} <a href="https://vinish.dev/free-3d-models/">vinish.dev</a> ·{' '}
            <a href={license}>CC BY 4.0</a>
            <br />
            {vehicles.map((v) => (
              <a href={v.media.source} key={v.id}>
                {v.media.title}{' '}
              </a>
            ))}
            <br />
            {t.modified}
          </p>
        </div>
        <div className="contact-listing">
          <span>{t.listedContact}</span>
          <strong>{business.contact.phone}</strong>
          <a href={business.contact.mapUrl} target="_blank" rel="noopener noreferrer" className="text-button">
            {t.publicListing}
          </a>
        </div>
        <a className="text-button" href="#experience">
          {t.back}
        </a>
      </footer>
      {detail && <Detail {...detail} t={t} close={closeDetail} book={book} />}
    </>
  )
}
