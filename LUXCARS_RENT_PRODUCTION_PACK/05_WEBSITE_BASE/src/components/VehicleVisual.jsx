import Icon from './Icon'
import React, { useEffect, useRef, useState } from 'react'
import { paints, vehicles } from '../data/vehicles'
import { wrapYaw } from '../scenes/journey'

export function VehicleVisual({
  media,
  t,
  name,
  interactive = false,
  params,
  onStatus,
  renderRef,
  chapterIndex,
}) {
  const canvas = useRef(),
    stage = useRef(),
    pending = useRef(params)
  const [near, setNear] = useState(false)
  const [loaded, setLoaded] = useState(null)
  const [failed, setFailed] = useState(null)
  const fallback = failed === media.src || failed === '*'
  const ready = loaded === media.src && !fallback
  const chapter = fallback ? chapterIndex : 0
  const poster = params?.tour ? media.scenes[chapter] : media.poster
  useEffect(() => {
    if (!near || !interactive || params?.tour) return
    // Preload other model angles for the selector.
    for (const v of vehicles) new Image().src = v.media.poster
  }, [near, interactive, !!params?.tour])
  useEffect(() => {
    if (!interactive || media.type !== 'glb') return
    const el = canvas.current
    if (!window.IntersectionObserver || !window.ResizeObserver) {
      setFailed('*')
      return
    }
    let inRange = false
    const syncVisibility = () => stage.current?.visible(inRange && !document.hidden)
    document.addEventListener('visibilitychange', syncVisibility)
    const visible = new IntersectionObserver(
      ([entry]) => {
        setNear(entry.isIntersecting)
        inRange = entry.isIntersecting
        syncVisibility()
      },
      { rootMargin: '100px' },
    )
    visible.observe(el)
    const lost = (e) => {
      e.preventDefault()
      setFailed('*')
    }
    el.addEventListener('webglcontextlost', lost)
    return () => {
      el.removeEventListener('webglcontextlost', lost)
      document.removeEventListener('visibilitychange', syncVisibility)
      visible.disconnect()
    }
  }, [interactive, media.type])
  useEffect(() => {
    if (!renderRef) return
    renderRef.current = () => {
      if (ready) stage.current?.update(pending.current)
    }
    return () => {
      renderRef.current = null
    }
  }, [renderRef, ready])
  useEffect(() => {
    pending.current = params
    if (ready) stage.current?.update(params)
  }, [params, ready])
  useEffect(() => {
    if (!near || fallback || (stage.current?.url === media.src && loaded === media.src)) return
    setLoaded(null)
    const abort = new AbortController()
    const signal = abort.signal
    async function load() {
      try {
        if (!stage.current) {
          const { createStudio } = await import('../scenes/studio')
          if (signal.aborted) return
          if (
            !canvas.current.getContext('webgl2', {
              alpha: true,
              antialias: true,
              powerPreference: 'low-power',
            })
          ) {
            setFailed('*')
            return
          }
          stage.current = createStudio(canvas.current, !!params.tour)
        }
        stage.current.update(pending.current)
        await stage.current.load(media.src, signal)
        if (!signal.aborted) {
          stage.current.url = media.src
          setLoaded(media.src)
        }
      } catch (error) {
        if (!signal.aborted) {
          if (import.meta.env.DEV) console.warn('3D fallback', media.src, error)
          setFailed(media.src)
        }
      }
    }
    const timeout = setTimeout(() => {
      abort.abort()
      setFailed(media.src)
    }, 18000)
    load().finally(() => clearTimeout(timeout))
    return () => {
      clearTimeout(timeout)
      abort.abort()
    }
  }, [near, media.src, fallback])
  useEffect(
    () => () => {
      stage.current?.destroy()
      stage.current = null
    },
    [fallback],
  )
  useEffect(() => {
    onStatus?.(ready)
  }, [ready, onStatus])
  return (
    <div className={'vehicle-visual ' + (ready ? 'ready' : '')} data-source={media.source}>
      <picture>
        {params?.tour && (
          <source media="(max-width:599px), (max-aspect-ratio: 11/10)" srcSet={media.compact[chapter]} />
        )}
        <img
          src={poster}
          key={poster}
          alt={ready ? '' : name + ' · ' + (params?.tour ? t.stage[chapter] : t.concept)}
          loading={params?.tour ? 'eager' : 'lazy'}
          draggable="false"
        />
      </picture>
      {interactive && (
        <>
          <canvas ref={canvas} role="img" aria-label={name + ' · ' + t.alt} aria-hidden={!ready} />
          <span role="status">{fallback ? t.still : near && !ready ? t.loading : ''}</span>
        </>
      )}
    </div>
  )
}

export default function Viewer({ v, t, initial, children, onFinish }) {
  const [ready, setReady] = useState(false)
  const [yaw, setYaw] = useState(0.92)
  const [door, setDoor] = useState(false),
    [cabin, setCabin] = useState(false)
  const [paint, setPaint] = useState(initial)
  useEffect(() => {
    setPaint(initial)
    setCabin(false)
    setYaw(0.92)
    setDoor(false)
  }, [v])

  const drag = useRef()
  const params = React.useMemo(() => ({ yaw, paint, door, cabin }), [yaw, paint, door, cabin])
  return (
    <div className="show-stage">
      <div className="stage-top">
        <span>
          {v.displayName} · {t.profileLabel}
        </span>
        {children}
      </div>
      <div
        className="orbit-stage"
        onPointerDown={(e) => {
          if (!ready || cabin) return
          drag.current = { x: e.clientX, yaw }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (drag.current) setYaw(wrapYaw(drag.current.yaw + (e.clientX - drag.current.x) * 0.012))
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <VehicleVisual
          interactive
          media={v.media}
          name={v.displayName}
          t={t}
          params={params}
          onStatus={setReady}
        />
      </div>
      <div className="controls">
        <label className="range-label">
          {t.orbit}
          <input
            type="range"
            min={-Math.PI}
            max={Math.PI}
            step=".01"
            value={yaw}
            disabled={!ready || cabin}
            onChange={(e) => setYaw(Number(e.target.value))}
          />
        </label>
        <button
          className="text-button"
          disabled={!ready}
          aria-pressed={door}
          onClick={() => {
            setCabin(false)
            setDoor(!door)
            if (!door) setYaw(1.95)
          }}
        >
          <Icon name="door" size={18} />
          {door ? t.closeDoor : t.door}
        </button>
        <button
          className="text-button"
          disabled={!ready}
          aria-pressed={cabin}
          onClick={() => {
            setDoor(false)
            setCabin(!cabin)
          }}
        >
          <Icon name={cabin ? 'front' : 'cabin'} size={18} />
          {cabin ? t.exterior : t.interior}
        </button>
        <div className="swatches" role="group" aria-label={t.colors}>
          <span>{t.colors}</span>
          {paints.map((c, i) => (
            <button
              key={c}
              disabled={!ready || cabin}
              title={t.finishes[i]}
              aria-label={t.finishes[i]}
              aria-pressed={paint === c}
              style={{ '--paint': '#' + c }}
              onClick={() => {
                setPaint(c)
                onFinish?.(c)
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
