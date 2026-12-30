import { useEffect } from 'react'

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title
      ? `${title} · XGamingUniverse111 Tienda`
      : 'XGamingUniverse111 · Tienda'
  }, [title])
}
