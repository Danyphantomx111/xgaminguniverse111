import { useEffect, useRef, useState } from 'react'

export default function GroundView({ children, className = '' }) {
  const ref = useRef(null)
  const [rot, setRot] = useState({ x: 0, y: 0 })
  const drag = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return undefined

    const onDown = (e) => {
      if (e.target.closest('a,button,input,select,textarea')) return
      drag.current = { x: e.clientX, y: e.clientY, rx: rot.x, ry: rot.y }
      el.setPointerCapture?.(e.pointerId)
    }
    const onMove = (e) => {
      if (!drag.current) return
      const dx = e.clientX - drag.current.x
      const dy = e.clientY - drag.current.y
      const nextY = Math.max(-28, Math.min(28, drag.current.ry + dx * 0.12))
      const nextX = Math.max(-10, Math.min(10, drag.current.rx - dy * 0.06))
      setRot({ x: nextX, y: nextY })
    }
    const onUp = () => { drag.current = null }
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [rot.x, rot.y])

  return (
    <div ref={ref} className={`ground-view ${className}`} style={{ '--cam-y': `${rot.y}deg`, '--cam-x': `${rot.x}deg` }}>
      {children}
    </div>
  )
}
