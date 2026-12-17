import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Check, ScanSearch } from 'lucide-react'
import { useAppContext } from '../AppContext.jsx'
import { analyzeUrl } from '../analyzeUrl.js'
import { DataStatus, HistoryPanel, PageIntro, RuleResults, StructureCard, UrlInput, VerdictCard } from '../components/AnalysisView.jsx'

const examples = [
  { id: 'ordinary', label: 'Обычная', url: 'https://docs.example/guide' },
  { id: 'mixed', label: 'Смешение букв', url: 'https://pаssport.example/login' },
  { id: 'subdomains', label: 'Поддомены', url: 'https://secure.portal.attacker.co.uk/' },
  { id: 'redirect', label: 'Редирект', url: 'https://portal.example/go?next=https%3A%2F%2Faccount.example%2Flogin' },
]
const EMPTY_REFERENCE = {}

export function CheckPage({ reference }) {
  const [value, setValue] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const { history, addHistory, clearHistory } = useAppContext()
  const location = useLocation()
  const navigate = useNavigate()
  const data = reference.data ?? EMPTY_REFERENCE
  const result = useMemo(() => submitted || value ? analyzeUrl(value, data) : null, [submitted, value, data])

  useEffect(() => {
    const sharedUrl = location.state?.sharedUrl
    if (typeof sharedUrl !== 'string') return
    setValue(sharedUrl)
    setSubmitted(true)
    const checked = analyzeUrl(sharedUrl, data)
    if (checked.valid) addHistory({ id: sharedUrl, value: sharedUrl, host: checked.hostname })
    navigate('/', { replace: true, state: null })
  }, [location.key, location.state, navigate, addHistory, data])

  function analyze(next = value) {
    setValue(next)
    setSubmitted(true)
    const checked = analyzeUrl(next, data)
    if (checked.valid) addHistory({ id: next, value: next, host: checked.hostname })
  }

  function updateValue(next) {
    setValue(next)
    setSubmitted(Boolean(next))
  }

  return <>
    <PageIntro eyebrow="ЛОКАЛЬНЫЙ АНАЛИЗ ССЫЛОК" title={<>Сначала адрес.<br /><span>Потом решение.</span></>} description="Разберите структуру URL и узнайте, какие признаки стоит перепроверить до перехода." />
    <div className="analyzer">
      <form onSubmit={event => { event.preventDefault(); analyze() }} noValidate>
        <UrlInput value={value} onChange={updateValue} onClear={() => { setValue(''); setSubmitted(false) }} />
        <button className="analyze-button" type="submit"><ScanSearch size={17} />Проверить ссылку<ArrowUpRight size={15} /></button>
      </form>
      <div className="examples"><span>УЧЕБНЫЕ ПРИМЕРЫ:</span>{examples.map(example => <button type="button" className="example-chip" key={example.id} onClick={() => analyze(example.url)}>{example.label}</button>)}</div>
      {result?.error && <p className="input-error" role="alert">{result.error}</p>}
      <DataStatus reference={reference} />
    </div>
    {result?.valid ? <section className="results">
      <div className="results-main"><VerdictCard result={result} /><StructureCard result={result} /><RuleResults result={result} /></div>
      <HistoryPanel items={history} selected={value} onSelect={next => analyze(next)} onClear={clearHistory} />
    </section> : <section className="welcome">
      <div className="welcome-card"><span className="welcome-illustration"><ScanSearch size={28} /></span><div><span className="eyebrow">БЕЗ ПЕРЕХОДА ПО ССЫЛКЕ</span><h2>Вставьте адрес для проверки</h2><p>Анализ выполняется в браузере. Сайт не открывает проверяемый адрес и не отправляет его на сервер.</p></div></div>
      <div className="welcome-points"><span><Check size={14} />14 локальных правил</span><span><Check size={14} />Справочные JSON-данные</span><span><Check size={14} />Без внешних запросов</span></div>
    </section>}
  </>
}
