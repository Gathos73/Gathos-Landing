import { useCallback, useEffect, useRef, useState } from 'react'
import { videoUrl } from '../discovery/catalog'

const clip = 'clay-marble-run'
const prompt = 'A marble rolls through a handmade clay course in a stop-motion studio.'

const SESSION = [
  { at: 0, type: 'cmd',  text: '$ gathos init --agent claude-code' },
  { at: 4, type: 'ok',   text: 'workspace linked · demo studio' },
  { at: 6, type: 'gap'  },
  { at: 8, type: 'cmd',  text: '$ gathos video.create \\' },
  { at: 12, type: 'cont', text: '    --prompt "handmade clay marble run, stop-motion studio" \\' },
  { at: 16, type: 'cont', text: '    --style Clay --generate-audio true' },
  { at: 19, type: 'api',  text: 'POST /api/v1/video-generation' },
  { at: 23, type: 'json', text: '{ mode: "t2av", style: "Clay", generate_audio: true }' },
  { at: 26, type: 'ok',   text: 'job_id   40fb4cf1-5cb4-4b91-92a0-2c816adfc757' },
  { at: 30, type: 'gap'  },
  { at: 32, type: 'cmd',  text: '$ gathos jobs.watch 40fb4cf1 --eta' },
  { at: 36, type: 'wait', text: 'queued       position 1       eta about 60s' },
]

const RESULT_STAGES = [
  { at: 36, label: 'Queued', value: '1 ahead', status: 'queued' },
  { at: 42, label: 'Rendering', value: 'frames + motion', status: 'composing frames' },
  { at: 86, label: 'Audio', value: 'generated', status: 'mixing generated audio' },
  { at: 100, label: 'Ready', value: 'video/mp4', status: 'completed' },
]

function JobProgress({ progress }) {
  const stage = RESULT_STAGES.findLast(stage => progress >= stage.at)
  const filled = Math.floor(progress / 10)
  const meter = '#'.repeat(filled).padEnd(10, '.')
  const status = stage?.status ?? 'initializing'

  return <Line type={progress === 100 ? 'ok' : 'wait'} text={`[${meter}]  ${progress}% · ${status}`} />
}

function Line({ type, text }) {
  if (type === 'gap') return <div className="term-line h-2.5" aria-hidden />

  const colour =
    type === 'cmd'  ? 'text-cream'
    : type === 'cont' ? 'text-cream/70 pl-4'
    : type === 'api'  ? 'text-slushie-500'
    : type === 'json' ? 'text-ube-300'
    : type === 'ok'   ? 'text-matcha-300'
    : type === 'wait' ? 'text-lemon-400'
                      : 'text-cream/80'

  const prefix =
    type === 'ok'   ? <span className="text-matcha-300 mr-3 shrink-0">✓</span>
    : type === 'wait' ? <span className="text-lemon-400 mr-3 shrink-0">⏳</span>
    : type === 'api' ? <span className="text-slushie-500 mr-3 shrink-0">→</span>
    : null

  return (
    <div className={`term-line flex font-mono text-[0.76rem] sm:text-[0.82rem] leading-[1.58] ${colour}`}>
      {prefix}
      <span className="whitespace-pre-wrap break-words">{text}</span>
    </div>
  )
}

function ResultPanel({ progress, reducedMotion, onRelease }) {
  return (
    <div className="result-preview h-full rounded-[22px] border border-white/10 bg-white/[0.04] p-3.5 md:p-4 flex flex-col">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <div className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-warm-silver">Live result</div>
          <div className="font-body text-sm font-semibold text-cream mt-0.5">Creator video job</div>
        </div>
        <span className="rounded-full bg-matcha-300/20 text-matcha-300 border border-matcha-300/30 px-2.5 py-1 font-mono text-[0.62rem] uppercase">
          t2av
        </span>
      </div>

      <div className="relative overflow-hidden rounded-[18px] border border-white/10 bg-black aspect-video">
        {progress === 100 ? (
          <video className="h-full w-full object-contain" controls playsInline muted autoPlay={!reducedMotion}
            onPlaying={onRelease} onError={onRelease}
            preload={reducedMotion ? 'none' : 'auto'} aria-label="Down the marble run"
            poster={videoUrl(clip, true)} src={videoUrl(clip)} />
        ) : (
          <div className="absolute inset-0 grid place-items-center font-mono text-matcha-300">
            <span>{progress}%</span>
            <span className="absolute bottom-3 left-3 text-xs text-cream/70">output.mp4</span>
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {RESULT_STAGES.map((stage) => (
          <div
            key={stage.label}
            style={{ opacity: progress >= stage.at ? 1 : 0.45 }}
            className="rounded-xl border border-white/10 bg-black/30 p-3 motion-safe:transition-opacity"
          >
            <div className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-warm-silver">{stage.label}</div>
            <div className="mt-1 text-[0.72rem] leading-snug text-cream/85">{stage.value}</div>
          </div>
        ))}
      </div>

      <div role="progressbar" aria-label="Video job replay" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}
        className="mt-4 rounded-full h-1.5 bg-white/10 overflow-hidden">
        <div style={{ transform: `scaleX(${progress / 100})` }} className="origin-left result-progress-fill h-full w-full rounded-full bg-matcha-300" />
      </div>

      <div className="mt-4 rounded-xl bg-black/35 border border-white/10 p-3 text-left">
        <div className="font-mono text-[0.6rem] uppercase tracking-[0.16em] text-warm-silver mb-1">Prompt</div>
        <div className="font-editorial italic text-[0.92rem] leading-snug text-cream/90">
          {prompt}
        </div>
      </div>
    </div>
  )
}

export default function HowItWorks() {
  const sectionRef = useRef(null)
  const cardRef = useRef(null)
  const released = useRef(false)
  const [progress, setProgress] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)

  const release = useCallback(() => {
    if (released.current) return
    released.current = true
    const track = sectionRef.current
    const card = cardRef.current
    // Retire the scroll track in both directions, preserving the visible frame.
    const before = card.getBoundingClientRect().top
    track.style.setProperty('--session-travel', '0px')
    const shift = card.getBoundingClientRect().top - before
    if (shift) window.scrollBy({ top: shift, behavior: 'instant' })
  }, [])

  useEffect(() => {
    const track = sectionRef.current
    const card = cardRef.current
    const header = document.querySelector('.dc-header')
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let pinTop = 0
    let fillDistance = 0
    let complete = false

    function measure() {
      frame = 0
      if (released.current || preference.matches) return
      const distance = pinTop - track.getBoundingClientRect().top
      if (!complete) {
        const value = Math.min(100, Math.max(0, Math.floor(distance / fillDistance * 100)))
        setProgress(value)
        complete = value === 100
      }
      // Allow native scroll to continue under the pinned frame while the MP4 buffers.
      if (complete && distance >= fillDistance && distance <= track.offsetHeight - card.offsetHeight) {
        track.style.setProperty('--session-travel', distance + window.innerHeight + 'px')
      }
    }

    function fit() {
      const headerBottom = (header?.offsetHeight ?? 0) + 12
      // On stacked layouts the terminal passes first and the result panel stays visible.
      const result = card.querySelector('.result-preview')
      const panelOffset = result.getBoundingClientRect().top - card.getBoundingClientRect().top
      const overflow = card.offsetHeight + headerBottom + 12 - window.innerHeight
      pinTop = headerBottom - Math.min(Math.max(0, overflow), panelOffset)
      fillDistance = Math.max(320, Math.round(window.innerHeight * 0.8))
      track.style.setProperty('--session-top', pinTop + 'px')
      if (!released.current && !complete) {
        track.style.setProperty('--session-travel', fillDistance + window.innerHeight + 'px')
      }
      schedule()
    }

    function schedule() {
      if (!released.current && !frame) frame = requestAnimationFrame(measure)
    }

    function syncPreference() {
      setReducedMotion(preference.matches)
      if (preference.matches) {
        setProgress(100)
        release()
      }
      fit()
    }

    syncPreference()
    const observer = new ResizeObserver(fit)
    observer.observe(card)
    if (header) observer.observe(header)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', fit)
    preference.addEventListener('change', syncPreference)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', fit)
      preference.removeEventListener('change', syncPreference)
    }
  }, [release])

  useEffect(() => {
    if (progress !== 100 || released.current) return
    // A blocked autoplay or stalled request must still let the reader continue.
    const timeout = window.setTimeout(release, 8000)
    return () => window.clearTimeout(timeout)
  }, [progress, release])

  return (
    <section id="video-session" aria-label="Creator video session replay" ref={sectionRef} className="dc-section dc-session-track">
      <div ref={cardRef} className="terminal-card max-w-6xl mx-auto rounded-[28px] overflow-hidden border-2 border-black bg-[#090909] shadow-[0_26px_80px_-36px_rgba(0,0,0,0.62)]">
        <div className="flex items-center gap-2 px-5 py-3 border-b border-white/10 bg-black/70">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 font-mono text-xs text-warm-silver">gathos · creator video session</span>
          <span className="ml-auto hidden sm:inline font-mono text-[0.65rem] text-matcha-300">live scroll replay</span>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1.02fr)_minmax(0,.98fr)]">
          <div className="p-5 md:p-8 space-y-1.5 overflow-x-auto">
            {SESSION.map((line, index) => (
              <div key={index} style={{ visibility: progress >= line.at ? 'visible' : 'hidden' }}>
                <Line type={line.type} text={line.text} />
              </div>
            ))}
            <JobProgress progress={progress} />
            <div style={{ visibility: progress === 100 ? 'visible' : 'hidden' }}>
              <Line type="ok" text="artifact     video/mp4 · clay-marble-run.mp4" />
            </div>
          </div>
          <div className="border-t lg:border-t-0 lg:border-l border-white/10 p-4 md:p-5 bg-white/[0.025]">
            <ResultPanel progress={progress} reducedMotion={reducedMotion} onRelease={release} />
          </div>
        </div>
      </div>
    </section>
  )
}
