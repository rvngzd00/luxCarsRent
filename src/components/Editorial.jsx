import React from 'react'
export default class Editorial extends React.Component {
  constructor(p) {
    super(p)
    this.state = { active: 'light' }
  }
  render() {
    const { t, car } = this.props
    const points = [
      { id: 'light', x: 17, y: 50, src: car.media.lamp },
      { id: 'wheel', x: 27, y: 68, src: car.media.wheel },
      { id: 'line', x: 47, y: 35, src: car.media.interior },
    ]
    const p = points.find((x) => x.id === this.state.active)
    return (
      <section className="section editorial" id="details">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{t.editorialKicker}</p>
            <h2>{t.editorialTitle}</h2>
          </div>
          <p>{t.editorialSub}</p>
        </div>
        <div className="editorial-grid">
          <div className="editorial-image">
            <img src={car.media.exterior} alt={t.editorialAlt} loading="lazy" />
            {points.map((a) => (
              <button
                type="button"
                className={'hotspot ' + (a.id === p.id ? 'active' : '')}
                aria-pressed={a.id === p.id}
                aria-label={t['hot_' + a.id]}
                key={a.id}
                onClick={() => this.setState({ active: a.id })}
                style={{ left: a.x + '%', top: a.y + '%' }}
              ></button>
            ))}
          </div>
          <div className="editorial-panel" aria-live="polite">
            <img key={car.id + p.id} className={p.id} src={p.src} alt={t['hot_' + p.id]} loading="lazy" />
            <div key={p.id + 'text'}>
              <p className="eyebrow">
                {car.displayName} · {t.study}
              </p>
              <h3>{t['hot_' + p.id]}</h3>
              <p>{t['desc_' + p.id]}</p>
            </div>
            <div className="editorial-buttons">
              {points.map((a) => (
                <button
                  type="button"
                  key={a.id}
                  aria-pressed={a.id === p.id}
                  className={a.id === p.id ? 'active' : ''}
                  onClick={() => this.setState({ active: a.id })}
                >
                  {t['hot_' + a.id]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    )
  }
}
