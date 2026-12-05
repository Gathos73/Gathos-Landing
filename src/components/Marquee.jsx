import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'

gsap.registerPlugin(useGSAP)

/**
 * Infinite horizontal marquee — GSAP powered.
 * Renders multiple identical item sets and translates by one exact set width.
 * This avoids the empty-gap/stopped look on wide screens when one item set is
 * shorter than the viewport.
 *
 * `speed` = pixels per second (higher is faster).
 */
export default function Marquee({ children, speed = 40, className = '', itemClassName = '', fadeClassName = 'from-cream' }) {
  const trackRef = useRef(null)
  const rootRef = useRef(null)
  const items = Array.isArray(children) ? children : [children]
  const copyCount = 8

  useGSAP(
    () => {
      const track = trackRef.current
      if (!track) return

      const firstSet = track.querySelector('[data-marquee-set]')
      if (!firstSet) return

      const media = gsap.matchMedia()
      media.add('(prefers-reduced-motion: no-preference)', () => {
        let tween
        function animate() {
          const width = firstSet.getBoundingClientRect().width
          if (!width) return
          const progress = tween?.progress() ?? 0
          tween?.kill()
          tween = gsap.fromTo(track, { x: speed < 0 ? -width : 0 }, {
            x: speed < 0 ? 0 : -width,
            duration: width / Math.max(1, Math.abs(speed)),
            ease: 'none',
            repeat: -1,
            force3D: true,
          }).progress(progress)
        }
        animate()
        const observer = new ResizeObserver(animate)
        observer.observe(firstSet)
        return () => {
          observer.disconnect()
          tween?.kill()
        }
      })
      return () => media.revert()
    },
    { scope: rootRef }
  )

  return (
    <div ref={rootRef} className={`relative overflow-hidden ${className}`}>
      <div ref={trackRef} className="flex w-max will-change-transform motion-reduce:w-full motion-reduce:!transform-none">
        {Array.from({ length: copyCount }).map((_, copyIndex) => (
          <div key={copyIndex} data-marquee-set aria-hidden={copyIndex > 0 || undefined}
            className={`flex shrink-0 gap-3 pr-3 ${copyIndex > 0 ? 'motion-reduce:hidden' : 'motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:pr-0'}`}>
            {items.map((child, itemIndex) => (
              <span key={`${copyIndex}-${itemIndex}`} className={itemClassName}>{child}</span>
            ))}
          </div>
        ))}
      </div>
      <div className={`absolute left-0 top-0 bottom-0 w-20 pointer-events-none motion-reduce:hidden bg-gradient-to-r ${fadeClassName} to-transparent`} />
      <div className={`absolute right-0 top-0 bottom-0 w-20 pointer-events-none motion-reduce:hidden bg-gradient-to-l ${fadeClassName} to-transparent`} />
    </div>
  )
}
