import { useEffect, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Check, ChevronRight, Clock3, Copy, ExternalLink, Fingerprint, Globe2, Link2, LockKeyhole, Moon, ScanSearch, ShieldAlert, ShieldCheck, Sun, Trash2 } from 'lucide-react'
import { analyzeUrl } from './analyzeUrl.js'

const examples = ['https://developer.mozilla.org/ru/', 'http://secure-login.example.com.verify-account.top', 'https://аррӏе.com', 'https://bit.ly/4abcXYZ']
const verdictCopy = { clear: { title: 'Выглядит чисто', text: 'Явных подозрительных признаков не найдено.', Icon: ShieldCheck }, caution: { title: 'Проверьте внимательнее', text: 'Нашли признаки, которые стоит перепроверить.', Icon: ShieldAlert }, danger: { title: 'Есть подозрительные признаки', text: 'Не открывайте ссылку, пока не проверите её источник.', Icon: ShieldAlert } }

function Header({ theme, onThemeToggle }) { return <header className="topbar"><a className="brand" href="#top" aria-label="LinkLens — наверх"><span className="brand-mark"><ScanSearch size={19} /></span><span>link<span className="brand-accent">lens</span></span></a><div className="top-note"><span className="live-dot" />Работает локально <span className="top-divider">·</span> ваши ссылки никуда не отправляются</div><div className="header-actions"><button className="theme-toggle" type="button" onClick={onThemeToggle} aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'} title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}>{theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}<span>{theme === 'dark' ? 'Светлая' : 'Тёмная'}</span></button><a className="github-link" href="https://github.com/Adil0224/linkanalyzer" target="_blank" rel="noreferrer">Проект на GitHub <ExternalLink size={14} /></a></div></header> }

function UrlBar({ value, onChange, onClear }) { return <div className="url-bar"><Link2 className="url-icon" size={19} /><input aria-label="Вставьте ссылку для анализа" placeholder="Вставьте ссылку, например https://example.com" value={value} onChange={event => onChange(event.target.value)} onKeyDown={event => event.key === 'Escape' && onClear()} spellCheck="false" autoComplete="off" />{value && <button className="clear-input" type="button" onClick={onClear} aria-label="Очистить поле">×</button>}<span className="input-hint">ENTER</span></div> }

function VerdictCard({ result, copyStatus, onCopy }) { if (!result?.valid) return null; const config = verdictCopy[result.verdict]; const Icon = config.Icon; return <section className={`verdict ${result.verdict}`} aria-live="polite"><span className="verdict-icon"><Icon size={21} /></span><div className="verdict-copy"><strong>{config.title}</strong><span>{config.text}</span></div><div className="risk-score"><b>{result.risks}</b><span>сигналов</span></div><button className="copy-report" type="button" onClick={onCopy} aria-label={copyStatus === 'copied' ? 'Сводка скопирована' : copyStatus === 'error' ? 'Не удалось скопировать сводку' : 'Скопировать безопасную сводку'} title="Копировать безопасную сводку">{copyStatus === 'copied' ? <Check size={15} /> : <Copy size={15} />}<span>{copyStatus === 'copied' ? 'Скопировано' : copyStatus === 'error' ? 'Ошибка' : 'Копировать'}</span></button></section> }

function StructureCard({ result }) { if (!result?.valid) return null; const fields = [{ name: 'Протокол', value: result.url.protocol.replace(':',''), icon: <LockKeyhole size={16} />, safe: result.url.protocol === 'https:' }, { name: 'Домен', value: result.hostname, icon: <Globe2 size={16} /> }, { name: 'ASCII-форма', value: result.asciiHost, icon: <Fingerprint size={16} /> }, { name: 'Путь', value: result.url.pathname || '/', icon: <ArrowDownRight size={16} /> }, { name: 'Параметры', value: result.url.search || 'нет', icon: <span className="query-icon">?</span> }, { name: 'Фрагмент', value: result.url.hash || 'нет', icon: <span className="query-icon">#</span> }]; return <section className="panel structure-panel"><div className="panel-heading"><div><span className="eyebrow">РАЗБОР АДРЕСА</span><h2>Из чего состоит ссылка</h2></div><span className="heading-icon"><Link2 size={17} /></span></div><div className="structure-grid">{fields.map(field => <div className="field" key={field.name}><span className="field-label">{field.icon}{field.name}</span><code className={field.safe ? 'field-safe' : ''} title={field.value}>{field.value}</code></div>)}</div></section> }

function RuleList({ result }) { if (!result?.valid) return null; return <section className="panel rules-panel"><div className="panel-heading"><div><span className="eyebrow">ПРОВЕРКА ПРАВИЛ</span><h2>Что мы заметили</h2></div><span className="rule-count">{result.rules.length} проверок</span></div><div className="rule-list">{result.rules.map((rule,index) => <article className={`rule ${rule.flag ? 'flagged' : ''}`} key={rule.title}><span className="rule-status">{rule.flag ? <ArrowUpRight size={15} /> : <Check size={15} />}</span><div><h3>{rule.title}</h3><p>{rule.detail}</p></div><span className={`rule-tag ${rule.flag ? 'tag-check' : ''}`}>{rule.flag ? 'проверить' : 'чисто'}</span><span className="rule-index">{String(index + 1).padStart(2,'0')}</span></article>)}</div><p className="disclaimer">Проверка анализирует только сам адрес. Она не открывает сайт и не гарантирует безопасность страницы.</p></section> }

function HistoryPanel({ items, selected, onSelect, onClear }) { return <aside className="panel history-panel"><div className="panel-heading"><div><span className="eyebrow">ВАШ БРАУЗЕР</span><h2>Недавние ссылки</h2></div><Clock3 size={17} className="muted-icon" /></div>{items.length === 0 ? <div className="empty-history"><span className="empty-icon"><Clock3 size={19} /></span><p>Здесь появятся ссылки,<br />которые вы проверили.</p></div> : <><div className="history-list">{items.map(item => <button type="button" className={`history-item ${selected === item.value ? 'selected' : ''}`} onClick={() => onSelect(item.value)} key={item.value}><span className="history-dot" /><span className="history-text"><b>{item.host}</b><small>{item.value}</small></span><ChevronRight size={15} /></button>)}</div><button className="clear-history" type="button" onClick={onClear}><Trash2 size={14} />Очистить историю</button></>}<div className="privacy-note"><LockKeyhole size={15} /><span><b>Только у вас</b><br />История хранится в этой вкладке и не отправляется на сервер.</span></div></aside> }

export default function App() {
  const [value,setValue] = useState('')
  const [history,setHistory] = useState([])
  const [active,setActive] = useState(false)
  const [copyStatus, setCopyStatus] = useState('idle')
  const [theme, setTheme] = useState(() => {
    try {
      const savedTheme = localStorage.getItem('linklens-theme')
      if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme
    } catch { /* Storage can be disabled by browser settings. */ }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })
  useEffect(() => {
    try { localStorage.setItem('linklens-theme', theme) }
    catch { /* The theme still works for this visit if storage is unavailable. */ }
  }, [theme])
  const result = useMemo(() => active ? analyzeUrl(value) : null,[value,active])
  const analyze = next => { setValue(next); setActive(true); setCopyStatus('idle'); if (next.trim()) { const parsed = analyzeUrl(next); if (parsed.valid) setHistory(items => [{value:next,host:parsed.hostname},...items.filter(item => item.value !== next)].slice(0,6)) } }
  const copyReport = async () => {
    if (!result?.valid) return
    const config = verdictCopy[result.verdict]
    const flaggedRules = result.rules.filter(rule => rule.flag).map(rule => `• ${rule.title}`)
    const parameterNames = [...new Set(result.url.searchParams.keys())]
    const report = [
      'LinkLens — сводка проверки',
      `Домен: ${result.hostname}`,
      `Протокол: ${result.url.protocol.replace(':', '')}`,
      `Итог: ${config.title}`,
      `Найдено сигналов: ${result.risks}`,
      `Сигналы:\n${flaggedRules.length ? flaggedRules.join('\n') : '• Не обнаружены'}`,
      `Параметры URL: ${parameterNames.length ? `${parameterNames.join(', ')} (значения скрыты)` : 'нет'}`,
      'Проверка эвристическая и не гарантирует безопасность сайта.',
    ].join('\n')
    try {
      await navigator.clipboard.writeText(report)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
  }
  return <div id="top" className="app-shell" data-theme={theme}><Header theme={theme} onThemeToggle={() => setTheme(current => current === 'dark' ? 'light' : 'dark')} /><main><section className="hero"><div className="hero-badge"><span className="badge-spark">✳</span>ПОНЯТЬ ССЫЛКУ — ЗНАЧИТ ЗАМЕТИТЬ ПОДМЕНУ</div><h1>Не просто ссылка.<br /><span>Разложим всё по полочкам.</span></h1><p className="hero-copy">Проверьте адрес до перехода: разберём его структуру и<br className="desktop-break" /> объясним каждый подозрительный сигнал простым языком.</p><div className="analyzer"><form onSubmit={event => {event.preventDefault(); analyze(value)}}><UrlBar value={value} onChange={next => {setValue(next);setActive(Boolean(next));setCopyStatus('idle')}} onClear={() => {setValue('');setActive(false);setCopyStatus('idle')}} /><button className="analyze-button" type="submit"><ScanSearch size={17} />Проверить ссылку<ArrowUpRight size={15} /></button></form><div className="examples"><span>ПОПРОБУЙТЕ:</span>{examples.map((example,index)=><button type="button" className="example-chip" key={example} onClick={()=>analyze(example)}><span className={`example-dot dot-${index}`} />{['Чистая','Подмена','Кириллица','Короткая'][index]}</button>)}</div>{result?.error&&<p className="input-error" role="alert">{result.error}</p>}</div></section>
  {result?.valid ? <section className="results"><div className="results-main"><VerdictCard result={result} copyStatus={copyStatus} onCopy={copyReport}/><StructureCard result={result}/><RuleList result={result}/></div><HistoryPanel items={history} selected={value} onSelect={next=>analyze(next)} onClear={()=>setHistory([])}/></section> : <section className="welcome"><div className="welcome-card"><span className="welcome-illustration"><ScanSearch size={28}/></span><div><span className="eyebrow">ВАШ ПРИВАТНЫЙ ИНСПЕКТОР</span><h2>Сначала — адрес. Потом — решение.</h2><p>Вставьте ссылку сверху, и мы покажем протокол, домен, путь и все найденные сигналы риска.</p></div><div className="welcome-arrow"><ArrowUpRight size={20}/></div></div><div className="welcome-points"><span><Check size={14}/>11 локальных проверок</span><span><Check size={14}/>Без сетевых запросов</span><span><Check size={14}/>Объяснение каждого правила</span></div></section>}
  </main><footer><span>© 2026 <b>LinkLens</b> <span className="footer-sep">·</span> Учебный проект по цифровой безопасности</span><span className="footer-right"><span className="live-dot"/>Анализ происходит на вашем устройстве</span></footer></div>
}
