import { useEffect, useRef, useState } from 'react'

export default function Reveal({
  as: Tag = 'div',
  className = '',
  delay = 0,
  threshold = 0.12,
  once = true,
  children,
  ...props
}) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || visible) return undefined

    const show = () => setVisible(true)

    // Fallback: si ya está en viewport al montar (o cerca), mostrar.
    const inView = () => {
      const r = node.getBoundingClientRect()
      const vh = window.innerHeight || document.documentElement.clientHeight
      return r.bottom > -40 && r.top < vh + 40
    }
    if (inView()) {
      show()
      return undefined
    }

    if (typeof IntersectionObserver === 'undefined') {
      show()
      return undefined
    }

    // Fallback de seguridad por si el observer no dispara en algún entorno.
    const timer = window.setTimeout(() => {
      if (inView()) show()
    }, 900 + delay)

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            show()
            if (once) observer.unobserve(entry.target)
          } else if (!once) {
            setVisible(false)
          }
        })
      },
      { threshold, rootMargin: '0px 0px 40px 0px' },
    )

    observer.observe(node)
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [delay, once, threshold, visible])

  return (
    <Tag
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`.trim()}
      style={delay ? { '--reveal-delay': `${delay}ms` } : undefined}
      {...props}
    >
      {children}
    </Tag>
  )
}
