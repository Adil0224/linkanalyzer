import { useEffect, useState } from 'react'

export function useReferenceData() {
  const [state, setState] = useState({ status: 'loading', data: null, error: '' })

  useEffect(() => {
    const controller = new AbortController()

    async function loadReferenceData() {
      setState({ status: 'loading', data: null, error: '' })
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}reference-data.json`, { signal: controller.signal })
        if (!response.ok) throw new Error(`Не удалось загрузить справочник (HTTP ${response.status}).`)
        const data = await response.json()
        const validShape = data
          && Array.isArray(data.publicSuffixes)
          && data.publicSuffixes.every(item => typeof item === 'string')
          && Array.isArray(data.protectedDomains)
          && data.protectedDomains.every(item => typeof item === 'string')
          && Array.isArray(data.rules)
          && data.rules.every(item => typeof item.id === 'string' && typeof item.title === 'string' && typeof item.description === 'string')
          && Array.isArray(data.batchExamples)
          && data.batchExamples.every(item => typeof item.id === 'string' && typeof item.url === 'string')
        if (!validShape) throw new Error('Файл справочника имеет неверную структуру.')
        const hasEntries = data.publicSuffixes.length > 0 && data.protectedDomains.length > 0 && data.rules.length > 0 && data.batchExamples.length > 0
        setState({ status: hasEntries ? 'ready' : 'empty', data, error: '' })
      } catch (error) {
        if (error.name !== 'AbortError') {
          setState({ status: 'error', data: null, error: error.message || 'Ошибка загрузки справочника.' })
        }
      }
    }

    loadReferenceData()
    return () => controller.abort()
  }, [])

  return state
}
