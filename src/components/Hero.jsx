import React, { useEffect, useMemo, useRef, useState } from 'react'
import { chapter, stops, cinematic } from '../scenes/journey'
import { VehicleVisual } from './VehicleVisual'
import Icon from './Icon'

export default function Hero({ t, car, paint }) {
  const section = useRef(null)
  const line = useRef(null)
  const redraw = useRef(null)
  const pose = useRef({ current: 0, yaw: 0 })
  const drag = useRef(null)
  const [index, setIndex] = useState(0)
  const [ready, setReady] = useState(false)
  const current = useRef(0)
  const [offset, setOffset] = useState(0)
  const [lamps, setLamps] = useState(true)
  const params = useMemo(() => ({ paint, lamps, tour: pose.current }), [paint, lamps])
  function turn(value) {
    const clamped = Math.max(-1.15, Math.min(1.15, value))
    pose.current.yaw = clamped
    setOffset(clamped)
    redraw.current?.()
  }
  useEffect(() => turn(0), [car, index])

  function frame(progress) {
    pose.current.current = progress
    redraw.current?.()
    const next = chapter(progress)
    if (current.current !== next) {
      current.current = next
      setIndex(next)
    }
    if (line.current) line.current.style.transform = 'scaleX(' + progress + ')'
  }

  useEffect(() => {
    const query = matchMedia(cinematic)
    let cleanup
    function attach() {
      cleanup?.()
      if (!query.matches) {
        frame(stops[current.current])
        return
      }
      const el = section.current
      let disposed = false
      let tween
      const measure = () =>
        frame(
          Math.min(
            1,
            Math.max(
              0,
              (74 - el.getBoundingClientRect().top) / (el.offsetHeight - el.firstElementChild.offsetHeight),
            ),
          ),
        )
      measure()
      window.addEventListener('scroll', measure, { passive: true })
      window.addEventListener('resize', measure)
      const detach = () => {
        window.removeEventListener('scroll', measure)
        window.removeEventListener('resize', measure)
      }
      Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
        .then(([{ gsap }, { ScrollTrigger }]) => {
          if (disposed) return
          gsap.registerPlugin(ScrollTrigger)
          const state = { p: 0 }
          tween = gsap.to(state, {
            p: 1,
            ease: 'none',
            onUpdate: () => frame(state.p),
            scrollTrigger: {
              trigger: el,
              start: 'top 74px',
              end: 'bottom bottom',
              scrub: 0.32,
              invalidateOnRefresh: true,
            },
          })
          detach()
        })
        .catch(() => {
          /* Native scroll measurement remains active. */
        })
      cleanup = () => {
        disposed = true
        detach()
        tween?.scrollTrigger?.kill()
        tween?.kill()
      }
    }
    attach()
    query.addEventListener('change', attach)
    return () => {
      cleanup?.()
      query.removeEventListener('change', attach)
    }
  }, [])

  function choose(nextIndex) {
    if (!matchMedia(cinematic).matches) {
      frame(stops[nextIndex])
      return
    }
    const el = section.current
    window.scrollTo({
      top:
        nextIndex === 0
          ? 0
          : window.scrollY +
            el.getBoundingClientRect().top -
            74 +
            (el.offsetHeight - el.firstElementChild.offsetHeight) * stops[nextIndex],
      behavior: 'smooth',
    })
  }

  function onPointerDown(event) {
    if (!ready || index > 1 || event.target.closest('button')) return
    drag.current = { x: event.clientX, yaw: pose.current.yaw }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function onPointerMove(event) {
    if (!drag.current) return
    turn(drag.current.yaw + (event.clientX - drag.current.x) * 0.006)
  }
  function endDrag() {
    drag.current = null
  }

  const [first, second] = t.hero[index].split('\n')
  const interactive = ready && index < 2
  return (
    <section className="hero-scroll" id="experience" ref={section}>
      <div className="hero-sticky">
        <div
          className={'hero-stage' + (interactive ? ' rotatable' : '')}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
        >
          <VehicleVisual
            t={t}
            media={car.media}
            name={car.displayName}
            params={params}
            interactive
            renderRef={redraw}
            onStatus={setReady}
            chapterIndex={index}
          />
        </div>
        <div className="hero-copy">
          <p className="eyebrow">
            <i />
            {t.heroKicker}
          </p>
          <div className="phrase" key={index}>
            <h1>
              {first}
              <em>{second}</em>
            </h1>
            <p className="hero-sub">{t.tourSub[index]}</p>
          </div>
          <div className="hero-actions">
            <a className="button primary skip" href="#showroom">
              {t.explore}
            </a>
          </div>
        </div>
        <div className="hero-tools">
          <span>
            {car.displayName} <i /> {t.study}
          </span>
          {interactive && (
            <div className="turn">
              <button
                type="button"
                className="lamps"
                aria-label={t.hot_light}
                title={t.hot_light}
                aria-pressed={lamps}
                onClick={() => setLamps((x) => !x)}
              >
                <Icon name="lamps" size={22} />
              </button>
              <label>
                <Icon name="orbit" size={25} />
                {t.rotateHint}
                <input
                  aria-label={t.orbit}
                  type="range"
                  min="-1.15"
                  max="1.15"
                  step=".01"
                  value={offset}
                  onChange={(e) => turn(+e.target.value)}
                />
              </label>
              <button disabled={!offset} aria-label={t.reset} title={t.reset} onClick={() => turn(0)}>
                <Icon name="reset" size={17} />
              </button>
            </div>
          )}
        </div>
        <div className="hero-bottom">
          <button
            className="film-note"
            onClick={() =>
              index === 4 ? document.getElementById('showroom').scrollIntoView() : choose(index + 1)
            }
          >
            <Icon name="mouse" size={23} />
            {index === 4 ? t.garage : t.scroll}
          </button>
          <div className="stage-nav" role="group" aria-label={t.journey}>
            {t.stage.map((stage, i) => (
              <button
                type="button"
                key={i}
                onClick={() => choose(i)}
                aria-pressed={index === i}
                className={index === i ? 'active' : ''}
              >
                <Icon name={['front', 'profile', 'wheel', 'door', 'cabin'][i]} size={23} />
                <b>{stage}</b>
              </button>
            ))}
            <i ref={line} />
          </div>
        </div>
      </div>
    </section>
  )
}
