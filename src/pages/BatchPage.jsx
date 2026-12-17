import { useState } from 'react'
import { ArrowUpRight, FileJson, ScanSearch } from 'lucide-react'
import { Link } from 'react-router-dom'
import { analyzeUrl } from '../analyzeUrl.js'
import { DataStatus, PageIntro } from '../components/AnalysisView.jsx'

export function BatchPage({ reference }) {
  const [jsonText, setJsonText] = useState('')
  const [entries, setEntries] = useState(null)
  const [error, setError] = useState('')
  const data = reference.data ?? {}

  function loadExample() {
    setJsonText(JSON.stringify(data.batchExamples ?? [], null, 2))
    setEntries(null)
    setError('')
  }

  function checkBatch(event) {
    event.preventDefault()
    setError('')
    try {
      const parsed = JSON.parse(jsonText)
      if (!Array.isArray(parsed)) throw new Error('Ожидается JSON-массив объектов с полями id и url.')
      if (parsed.length > 100) throw new Error('Для одного запуска можно проверить не более 100 ссылок.')
      const ids = new Set()
      for (const item of parsed) {
        if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id.trim() || typeof item.url !== 'string') {
          throw new Error('У каждой записи должны быть строковые поля id и url.')
        }
        if (ids.has(item.id)) throw new Error(`Идентификатор «${item.id}» повторяется. Значения id должны быть уникальными.`)
        ids.add(item.id)
      }
      setEntries(parsed.map(item => ({ ...item, result: analyzeUrl(item.url, data) })))
    } catch (parseError) {
      setEntries(null)
      setError(parseError instanceof SyntaxError ? 'Проверьте синтаксис JSON: строки и ключи должны быть в двойных кавычках.' : parseError.message)
    }
  }

  return <>
    <PageIntro eyebrow="ПАКЕТНАЯ ПРОВЕРКА" title={<>Проверьте список<br /><span>ссылок за один раз.</span></>} description="Вставьте JSON-массив учебных адресов. Проверка выполняется локально и не открывает ссылки." />
    <section className="panel batch-panel">
      <div className="panel-heading"><div><span className="eyebrow">ФОРМАТ ВХОДНЫХ ДАННЫХ</span><h2>JSON-массив ссылок</h2></div><FileJson size={19} className="muted-icon" /></div>
      <p className="batch-help">Для каждого элемента нужны уникальный строковый <code>id</code> и строковый <code>url</code>. Лимит — 100 адресов.</p>
      <form onSubmit={checkBatch}>
        <label className="visually-hidden" htmlFor="batch-json">JSON со списком ссылок</label>
        <textarea id="batch-json" className="batch-input" value={jsonText} onChange={event => { setJsonText(event.target.value); setError('') }} placeholder={'[\n  { "id": "sample-1", "url": "https://docs.example/guide" }\n]'} spellCheck="false" />
        <div className="batch-actions"><button className="secondary-button" type="button" onClick={loadExample} disabled={!data.batchExamples?.length}>Загрузить примеры</button><button className="analyze-button" type="submit"><ScanSearch size={16} />Проверить список<ArrowUpRight size={14} /></button></div>
      </form>
      <DataStatus reference={reference} />
      {error && <p className="input-error" role="alert">{error}</p>}
    </section>
    {entries && <section className="batch-results" aria-live="polite">
      <div className="panel-heading"><div><span className="eyebrow">РЕЗУЛЬТАТ</span><h2>Проверено: {entries.length}</h2></div></div>
      {entries.length === 0 ? <p className="empty-message">Массив пустой. Добавьте хотя бы одну запись и запустите проверку.</p> : <div className="batch-list">{entries.map(entry => <article className={`batch-result ${entry.result.valid && entry.result.risks ? 'has-risk' : ''}`} key={entry.id}>
        <div className="batch-result-heading"><span className="batch-id">{entry.id}</span><strong>{entry.result.valid ? `${entry.result.risks} сигнал(а)` : 'Не удалось разобрать'}</strong></div>
        <code className="batch-url">{entry.url}</code>
        <p>{entry.result.valid ? (entry.result.rules.filter(rule => rule.flag).map(rule => rule.title).join(' · ') || 'Явных сигналов не найдено') : entry.result.error}</p>
        {entry.result.valid && <Link className="result-link" to="/" state={{ sharedUrl: entry.url }}>Открыть полный разбор <ArrowUpRight size={14} /></Link>}
      </article>)}</div>}
      <p className="disclaimer">Список анализируется в браузере. URL не загружаются и не передаются во внешние сервисы.</p>
    </section>}
  </>
}
