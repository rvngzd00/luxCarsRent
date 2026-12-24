import Icon from './Icon'
import React, { useState, useEffect, useRef } from 'react'
import Viewer, { VehicleVisual } from './VehicleVisual'
import { vehicles, examples } from '../data/vehicles'

function Facts({ v, t, full = false }) {
  const sample = examples[v.id]
  return (
    <dl>
      <div>
        <dt>{t.occasion}</dt>
        <dd>{t[sample.intent]}</dd>
      </div>
      <div>
        <dt>{t.seats}</dt>
        <dd>{sample.seats}</dd>
      </div>
      {full && (
        <div className="pending">
          <dt>{t.pending}</dt>
          <dd>
            {['model', 'year', 'trim', 'engine', 'power', 'gearbox', 'drive', 'luggage', 'policy']
              .map((k) => t[k])
              .join(' · ')}
          </dd>
        </div>
      )}
      <div>
        <dt>{t.price}</dt>
        <dd>{t.quote}</dd>
      </div>
    </dl>
  )
}
export function Detail({ v, t, close, book, paint }) {
  const ref = useRef()
  useEffect(() => {
    const prev = document.activeElement,
      el = ref.current
    el.showModal()
    return () => {
      el.close()
      prev?.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="detail-dialog"
      aria-labelledby="detail-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-inner">
        <button className="text-button close" onClick={close}>
          {t.close} ×
        </button>
        <div className="detail-info">
          <p className="eyebrow">{t.detail}</p>
          <h2 id="detail-title">{v.displayName}</h2>
          <p className="muted">{t.concept}</p>
          <Facts {...{ v, t }} full />
          <button className="button primary full" onClick={() => book(v.id)}>
            {t.requestFor}
          </button>
        </div>
        <Viewer v={v} t={t} initial={paint} />
      </div>
    </dialog>
  )
}
export default function Showroom({
  t,
  active,
  paint,
  onFinish,
  setActive,
  selected,
  toggleCompare,
  saved,
  toggleSave,
  openDetail,
  book,
}) {
  const [filter, setFilter] = useState('all')
  const list = vehicles.filter(
    (v) =>
      filter === 'all' || (filter === 'saved' ? saved.includes(v.id) : examples[v.id].category === filter),
  )
  const v = list.find((x) => x.id === active) || list[0]

  useEffect(() => {
    if (!list.some((x) => x.id === active)) setFilter('all')
  }, [active])
  function choose(k) {
    setFilter(k)
    const next = vehicles.find((x) => (k === 'saved' ? saved.includes(x.id) : examples[x.id].category === k))
    if (next) setActive(next.id)
  }
  return (
    <section className="section showroom" id="showroom">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{t.section}</p>
          <h2>{t.collection}</h2>
        </div>
        <p>{t.collectionSub}</p>
      </div>
      <div className="filterbar">
        {['all', 'sport', 'comfort', 'space', 'saved'].map((k) => (
          <button
            type="button"
            className={(filter === k ? 'active ' : '') + (k === 'saved' ? 'savefilter' : '')}
            aria-pressed={filter === k}
            key={k}
            onClick={() => choose(k)}
          >
            {k === 'saved' && <Icon name="heart" size={16} />}
            {k === 'saved' ? t.favorites + ' (' + saved.length + ')' : t[k]}
          </button>
        ))}
      </div>
      {v ? (
        <div className="showroom-grid">
          <aside className="model-list">
            {list.map((x) => (
              <button
                key={x.id}
                onClick={() => setActive(x.id)}
                className={v === x ? 'active' : ''}
                aria-pressed={v === x}
              >
                <img src={x.media.exterior} loading="lazy" alt="" width="140" height="51" />
                <span>
                  <b>{x.displayName}</b>
                  <small>{t[examples[x.id].category]}</small>
                </span>
              </button>
            ))}
          </aside>
          <Viewer v={v} t={t} initial={paint} onFinish={onFinish}>
            {
              <button
                aria-pressed={saved.includes(v.id)}
                className="text-button"
                onClick={() => {
                  toggleSave(v.id)
                  if (filter === 'saved' && list.length > 1) setActive(list.find((x) => x !== v).id)
                }}
              >
                <Icon name="heart" size={18} filled={saved.includes(v.id)} />{' '}
                {saved.includes(v.id) ? t.saved : t.save}
              </button>
            }
          </Viewer>
          <div className="model-details" key={v.id} aria-live="polite">
            <p className="eyebrow">{t[examples[v.id].category]}</p>
            <h3>{v.displayName}</h3>

            <Facts {...{ v, t }} />
            <button className="button primary full" onClick={() => book(v.id)}>
              {t.requestFor}
            </button>
            <button className="button outline full" onClick={() => openDetail(v.id, paint)}>
              {t.view}
              <Icon name="expand" size={16} />
            </button>
            <button
              className="text-button"
              aria-pressed={selected.includes(v.id)}
              onClick={() => toggleCompare(v.id)}
            >
              {selected.includes(v.id) ? '− ' + t.remove : '+ ' + t.compare}
            </button>
          </div>
        </div>
      ) : (
        <p role="status">{t.noFavorites}</p>
      )}
    </section>
  )
}
export function Compare({ t, selected, toggle, book }) {
  return (
    <section className="section compare-section" id="compare">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{t.compare}</p>
          <h2>{t.compareTitle}</h2>
        </div>
        <p aria-live="polite">{selected.length}/3</p>
      </div>
      <div className="compare-picks">
        {vehicles.map((v) => (
          <button
            key={v.id}
            className={selected.includes(v.id) ? 'active' : ''}
            aria-pressed={selected.includes(v.id)}
            onClick={() => toggle(v.id)}
          >
            {selected.includes(v.id) ? '−' : '+'} {v.displayName}
          </button>
        ))}
      </div>
      {selected.length < 2 ? (
        <p className="muted">{t.compareEmpty}</p>
      ) : (
        <div className="compare-table" style={{ '--cols': selected.length }}>
          {vehicles
            .filter((v) => selected.includes(v.id))
            .map((v) => (
              <article key={v.id}>
                <div className="compare-visual">
                  <VehicleVisual media={v.media} name={v.displayName} t={t} />
                </div>
                <h3>{v.displayName}</h3>
                <p className="muted">{t.concept}</p>
                <Facts {...{ v, t }} />
                <button className="button outline full" onClick={() => book(v.id)}>
                  {t.requestFor}
                </button>
              </article>
            ))}
        </div>
      )}
    </section>
  )
}
