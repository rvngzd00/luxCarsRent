import Icon from './Icon'
import React from 'react'
import {
  vehicles,
  examples,
  instant,
  timeZone,
  duration,
  validateInquiry,
  matchVehicles,
} from '../data/vehicles.js'
const fmt = (v, lang) => {
  try {
    return new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(
      new Date(instant(v)),
    )
  } catch {
    return v
  }
}
export class Matchmaker extends React.Component {
  constructor(p) {
    super(p)
    this.state = { people: '2', intent: 'weekend', result: null }
  }
  render() {
    const { t, book } = this.props,
      { people, intent, result } = this.state
    const preview = result?.length ? result[0] : this.props.car
    return (
      <section className="section concierge" id="concierge">
        <div className="concierge-art">
          <img
            key={preview.id}
            loading="lazy"
            src={preview.media.detail}
            alt={preview.displayName + ' · ' + t.study}
          />
          <span className="concept-caption">
            {preview.displayName} · {t.study}
          </span>
        </div>
        <div className="concierge-content">
          <p className="eyebrow">{t.matchKicker}</p>
          <h2>{t.matchTitle}</h2>
          <p>{t.matchSub}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              this.setState({ result: matchVehicles(people, intent) })
            }}
          >
            <fieldset>
              <legend>{t.occasion}</legend>
              <div className="choices">
                {['weekend', 'business', 'group'].map((x) => (
                  <button
                    type="button"
                    key={x}
                    aria-pressed={intent === x}
                    className={intent === x ? 'active' : ''}
                    onClick={() => this.setState({ intent: x, result: null })}
                  >
                    {t[x]}
                  </button>
                ))}
              </div>
            </fieldset>
            <label>
              {t.people}
              <select
                value={people}
                onChange={(e) => this.setState({ people: e.target.value, result: null })}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <button className="button primary" type="submit">
              {t.match}
            </button>
          </form>
          {result && (
            <div className="match-result" role="status">
              {result.length ? (
                <div className="fragment">
                  <span className="eyebrow">{t.result}</span>
                  <b>
                    {result[0].displayName} · {t[examples[result[0].id].category]}
                  </b>
                  <span className="muted">
                    {t.seats} · {examples[result[0].id].seats}
                  </span>
                  <button className="text-button" onClick={() => book(result[0].id)}>
                    {t.requestFor}
                  </button>
                </div>
              ) : (
                t.noMatch
              )}
            </div>
          )}
        </div>
      </section>
    )
  }
}
export default class Booking extends React.Component {
  constructor(p) {
    super(p)
    this.state = {
      start: '',
      end: '',
      pickup: '',
      dropoff: '',
      same: false,
      notes: '',
      error: null,
      summary: null,
      copied: false,
    }
  }
  componentDidUpdate(prev) {
    if (prev.lang !== this.props.lang && this.state.copied) this.setState({ copied: false })
    if (prev.vehicle !== this.props.vehicle) this.setState({ summary: null, error: null, copied: false })
  }
  field(k, v) {
    this.setState({ [k]: v, error: null, summary: null, copied: false })
  }
  async copySummary(s) {
    try {
      await navigator.clipboard.writeText(s)
      this.setState({ copied: true })
    } catch {
      this.setState({ copied: 'fail' })
    }
  }
  render() {
    let { t, lang, vehicle, setVehicle } = this.props
    let { start, end, pickup, dropoff, notes, error, summary, copied } = this.state
    if (this.state.same) dropoff = pickup
    let days = duration(start, end)
    let model = vehicles.find((v) => v.id === vehicle)
    const invalid = {
      vehicleError: 'vehicle',
      startError: 'start',
      endError: 'end',
      pastError: 'start',
      dateError: 'end',
      locationError: pickup.trim() ? 'dropoff' : 'pickup',
    }[error]
    const fieldProps = (k) => ({
      required: true,
      id: 'inquiry-' + k,
      'aria-invalid': invalid === k,
      'aria-describedby': invalid === k ? 'form-error' : k === 'start' || k === 'end' ? 'zone' : undefined,
    })
    const message = (k) =>
      invalid === k ? (
        <span id="form-error" className="error" role="alert">
          {t[error]}
        </span>
      ) : null
    const summaryText = summary
      ? [
          t.summary,
          t.concept,
          summary.model,
          t.zone,
          t.start + ': ' + fmt(summary.start, lang),
          t.end + ': ' + fmt(summary.end, lang),
          t.pickup + ': ' + summary.pickup,
          t.dropoff + ': ' + summary.dropoff,
          t.days + ': ' + summary.days,
          t.price + ': ' + t.quote,
          summary.notes?.trim() && t.notes + ': ' + summary.notes,
          t.noSend,
        ]
          .filter(Boolean)
          .join('\n')
      : ''
    return (
      <section className="section booking" id="booking" tabIndex={-1}>
        <div className="booking-intro">
          <p className="eyebrow">{t.bookingKicker}</p>
          <h2>{t.bookingTitle}</h2>
          <p>{t.bookingSub}</p>
          <div className="booking-aside">
            <img key={model.id} width="960" height="470" src={model.media.inquiry} alt="" loading="lazy" />
            <span>{t.selected}</span>
            <strong>{model.displayName}</strong>
          </div>
        </div>
        <div className="booking-form">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const input = { vehicle, start, end, pickup, dropoff, notes },
                err = validateInquiry(input)
              this.setState(
                {
                  error: err,
                  summary: err ? null : { ...input, model: model.displayName, days },
                  copied: false,
                },
                () => {
                  if (err) document.querySelector('.booking-form [aria-invalid=true]')?.focus()
                  else document.querySelector('.summary')?.focus()
                },
              )
            }}
            autoComplete="off"
            noValidate
          >
            <label>
              {t.vehicle}
              <select
                {...fieldProps('vehicle')}
                value={vehicle}
                onChange={(e) => {
                  setVehicle(e.target.value)
                  this.setState({ summary: null, error: null })
                }}
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.displayName} — {t[examples[v.id].category]}
                  </option>
                ))}
              </select>
              {message('vehicle')}
            </label>
            <fieldset className="form-group">
              <legend>{t.datesGroup}</legend>
              <div className="form-grid">
                <label>
                  {t.start}
                  <input
                    type="datetime-local"
                    {...fieldProps('start')}
                    value={start}
                    onChange={(e) => this.field('start', e.target.value)}
                  />
                  {message('start')}
                </label>
                <label>
                  {t.end}
                  <input
                    type="datetime-local"
                    {...fieldProps('end')}
                    value={end}
                    onChange={(e) => this.field('end', e.target.value)}
                  />
                  {message('end')}
                </label>
              </div>
            </fieldset>
            <fieldset className="form-group">
              <legend>{t.handoverGroup}</legend>
              <div className="form-grid">
                <label>
                  <span>
                    <Icon name="pin" size={16} />
                    {t.pickup}
                  </span>
                  <input
                    maxLength={100}
                    {...fieldProps('pickup')}
                    value={pickup}
                    placeholder={t.place}
                    onChange={(e) => this.field('pickup', e.target.value)}
                  />
                  {message('pickup')}
                </label>
                <label>
                  <span>
                    <Icon name="pin" size={16} />
                    {t.dropoff}
                  </span>
                  <input
                    maxLength={100}
                    {...fieldProps('dropoff')}
                    readOnly={this.state.same}
                    value={dropoff}
                    placeholder={t.place}
                    onChange={(e) => this.field('dropoff', e.target.value)}
                  />
                  {message('dropoff')}
                </label>
              </div>
              <label className="same">
                <input
                  type="checkbox"
                  checked={this.state.same}
                  onChange={(e) => this.field('same', e.target.checked)}
                />
                {t.same}
              </label>
            </fieldset>
            <label>
              {t.notes}
              <textarea
                rows="2"
                maxLength="400"
                value={notes}
                placeholder={t.notesHint}
                onChange={(e) => this.field('notes', e.target.value)}
              />
            </label>
            <p id="zone" className="fine">
              {t.zone}
            </p>
            <div className="estimate" aria-live="polite">
              <div>
                <span>{t.days}</span>
                <strong>{days ?? '—'}</strong>
              </div>
              <div>
                <span>{t.price}</span>
                <strong>{t.quote}</strong>
              </div>
            </div>

            <button type="submit" className="button primary full">
              {t.preview}
            </button>
            <p className="fine">
              {t.noSend} {t.privacy}
            </p>
          </form>
          {summary && (
            <div tabIndex={-1} className="summary" aria-live="polite">
              <h3>{t.summary}</h3>
              <pre>{summaryText.slice(t.summary.length + 1)}</pre>
              <button className="button outline" onClick={() => this.copySummary(summaryText)}>
                {copied === true ? t.copied : t.copy}
              </button>
              {copied === 'fail' && <p>{t.noCopy}</p>}
            </div>
          )}
        </div>
      </section>
    )
  }
}
