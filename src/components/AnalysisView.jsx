import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Check, Clock3, Copy, Fingerprint, Globe2, Link2, LockKeyhole, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react'

const verdictCopy = {
  clear: { title: 'Явных сигналов не найдено', text: 'Это результат локальных эвристик, а не гарантия безопасности.', Icon: ShieldCheck },
  caution: { title: 'Проверьте ссылку внимательнее', text: 'Некоторые признаки требуют дополнительной проверки.', Icon: ShieldAlert },
  danger: { title: 'Найдено несколько сигналов', text: 'Не вводите данные, пока не проверите адрес и отправителя.', Icon: ShieldAlert },
}

export function PageIntro({ eyebrow, title, description }) {
  return <section className="page-intro">
    <span className="hero-badge"><span className="badge-spark">✳</span>{eyebrow}</span>
    <h1>{title}</h1>
    <p>{description}</p>
  </section>
}

export function DataStatus({ reference }) {
  if (reference.status === 'loading') return <p className="data-status" role="status">Загружаем локальный справочник…</p>
  if (reference.status === 'error') return <p className="data-status error" role="alert">{reference.error} Базовая проверка продолжает работать без справочных списков.</p>
  if (reference.status === 'empty') return <p className="data-status" role="status">Справочник пока пуст. Базовая проверка доступна.</p>
  return null
}

export function UrlInput({ value, onChange, onClear }) {
  return <div className="url-bar">
    <Link2 className="url-icon" size={19} aria-hidden="true" />
    <input aria-label="Вставьте ссылку для анализа" placeholder="Вставьте ссылку, например https://example.com" value={value}
      onChange={event => onChange(event.target.value)} onKeyDown={event => event.key === 'Escape' && onClear()}
      spellCheck="false" autoComplete="off" inputMode="url" />
    {value && <button className="clear-input" type="button" onClick={onClear} aria-label="Очистить поле">×</button>}
    <span className="input-hint">ENTER</span>
  </div>
}

export function VerdictCard({ result, onCopy }) {
  const [copyStatus, setCopyStatus] = useState('idle')
  if (!result?.valid) return null
  const config = verdictCopy[result.verdict]
  const Icon = config.Icon
  async function copyReport() {
    const flagged = result.rules.filter(rule => rule.flag).map(rule => `• ${rule.title}`)
    const names = [...new Set(result.url.searchParams.keys())]
    const report = [
      'LinkLens — сводка локальной проверки',
      `Домен: ${result.hostname}`,
      `Основной домен: ${result.registrableDomain}`,
      `Протокол: ${result.url.protocol.replace(':', '')}`,
      `Итог: ${config.title}`,
      `Найдено сигналов: ${result.risks}`,
      `Сигналы:\n${flagged.length ? flagged.join('\n') : '• Не обнаружены'}`,
      `Имена параметров: ${names.length ? names.join(', ') : 'нет'} (значения скрыты)`,
      'Анализ эвристический и не гарантирует безопасность сайта.',
    ].join('\n')
    try {
      await navigator.clipboard.writeText(report)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
  }
  return <section className={`verdict ${result.verdict}`} aria-live="polite">
    <span className="verdict-icon"><Icon size={21} aria-hidden="true" /></span>
    <div className="verdict-copy"><strong>{config.title}</strong><span>{config.text}</span></div>
    <div className="risk-score"><b>{result.risks}</b><span>сигналов</span></div>
    <button className="copy-report" type="button" onClick={copyReport} aria-label="Скопировать сводку; значения параметров будут скрыты">
      {copyStatus === 'copied' ? <Check size={15} /> : <Copy size={15} />}
      <span>{copyStatus === 'copied' ? 'Скопировано' : copyStatus === 'error' ? 'Ошибка' : 'Копировать'}</span>
    </button>
  </section>
}

export function StructureCard({ result }) {
  if (!result?.valid) return null
  const fields = [
    { name: 'Протокол', value: result.url.protocol.replace(':', ''), icon: <LockKeyhole size={16} />, safe: result.url.protocol === 'https:' },
    { name: 'Hostname', value: result.hostname, icon: <Globe2 size={16} /> },
    { name: 'Основной домен', value: result.registrableDomain, icon: <Globe2 size={16} /> },
    { name: 'ASCII-форма', value: result.asciiHost, icon: <Fingerprint size={16} /> },
    { name: 'Путь', value: result.url.pathname || '/', icon: <ArrowDownRight size={16} /> },
    { name: 'Параметры', value: result.url.search ? `${result.url.searchParams.size} параметр(а)` : 'нет', icon: <span className="query-icon">?</span> },
    { name: 'Фрагмент', value: result.url.hash || 'нет', icon: <span className="query-icon">#</span> },
  ]
  return <section className="panel structure-panel">
    <div className="panel-heading"><div><span className="eyebrow">РАЗБОР АДРЕСА</span><h2>Из чего состоит ссылка</h2></div><span className="heading-icon"><Link2 size={17} /></span></div>
    <div className="structure-grid">{fields.map(field => <div className="field" key={field.name}>
      <span className="field-label">{field.icon}{field.name}</span><code className={field.safe ? 'field-safe' : ''} title={field.value}>{field.value}</code>
    </div>)}</div>
  </section>
}

export function RuleResults({ result }) {
  if (!result?.valid) return null
  return <section className="panel rules-panel">
    <div className="panel-heading"><div><span className="eyebrow">ПРОВЕРКА ПРАВИЛ</span><h2>Что заметил анализатор</h2></div><span className="rule-count">{result.rules.length} правил</span></div>
    <div className="rule-list">{result.rules.map((rule, index) => <article className={`rule ${rule.flag ? 'flagged' : ''}`} key={rule.id}>
      <span className="rule-status">{rule.flag ? <ArrowUpRight size={15} /> : <Check size={15} />}</span>
      <div><h3>{rule.title}</h3><p>{rule.detail}</p></div>
      <span className={`rule-tag ${rule.flag ? 'tag-check' : ''}`}>{rule.flag ? 'проверить' : 'чисто'}</span>
      <span className="rule-index">{String(index + 1).padStart(2, '0')}</span>
    </article>)}</div>
    <p className="disclaimer">Проверка анализирует адрес и учебные списки, не открывает сайты и не гарантирует безопасность страницы.</p>
  </section>
}

export function HistoryPanel({ items, selected, onSelect, onClear }) {
  return <aside className="panel history-panel">
    <div className="panel-heading"><div><span className="eyebrow">ТЕКУЩИЙ СЕАНС</span><h2>Недавние ссылки</h2></div><Clock3 size={17} className="muted-icon" /></div>
    {items.length === 0 ? <div className="empty-history"><span className="empty-icon"><Clock3 size={19} /></span><p>Здесь появятся ссылки,<br />которые вы проверили.</p></div> : <>
      <div className="history-list">{items.map(item => <button type="button" className={`history-item ${selected === item.value ? 'selected' : ''}`} onClick={() => onSelect(item.value)} key={item.id}>
        <span className="history-dot" /><span className="history-text"><b>{item.host}</b><small>{item.value}</small></span>
      </button>)}</div>
      <button className="clear-history" type="button" onClick={onClear}><Trash2 size={14} />Очистить историю</button>
    </>}
    <div className="privacy-note"><LockKeyhole size={15} /><span><b>Только в памяти вкладки</b><br />История не сохраняется и не отправляется на сервер.</span></div>
  </aside>
}
