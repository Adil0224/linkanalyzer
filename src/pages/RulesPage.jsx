import { BookOpen, Braces, Fingerprint, Globe2, ScanSearch } from 'lucide-react'
import { PageIntro, DataStatus } from '../components/AnalysisView.jsx'

const icons = [Globe2, Fingerprint, ScanSearch, Braces]

export function RulesPage({ reference }) {
  const rules = reference.data?.rules ?? []
  return <>
    <PageIntro eyebrow="СПРАВОЧНИК" title={<>Понимайте каждый<br /><span>сигнал проверки.</span></>} description="Здесь описаны эвристики LinkLens, учебные данные и ограничения автоматического анализа." />
    <DataStatus reference={reference} />
    {reference.status === 'ready' && <section className="panel reference-panel">
      <div className="panel-heading"><div><span className="eyebrow">ЛОКАЛЬНЫЕ ПРАВИЛА</span><h2>Что проверяется</h2></div><BookOpen size={19} className="muted-icon" /></div>
      {rules.length === 0 ? <p className="empty-message">Справочник правил пуст.</p> : <div className="reference-grid">{rules.map((rule, index) => {
        const Icon = icons[index % icons.length]
        return <article className="reference-card" key={rule.id}>
          <span className="reference-icon"><Icon size={17} aria-hidden="true" /></span>
          <div><h3>{rule.title}</h3><p>{rule.description}</p></div>
          <code>{String(index + 1).padStart(2, '0')}</code>
        </article>
      })}</div>}
    </section>}
    <section className="learning-note">
      <h2>Как читать результат</h2>
      <p>Правило отмечает конкретный признак в самом адресе. Несколько сигналов повышают повод для осторожности, но сами по себе не доказывают, что сайт мошеннический.</p>
      <p>Основной домен вычисляется по ограниченному учебному JSON-списку зон, а похожесть — по расстоянию Левенштейна. Эти списки не являются полным публичным реестром доменов.</p>
      <p className="disclaimer">Приложение не проверяет репутацию сайта, сертификат, содержимое страницы или конечный адрес короткой ссылки.</p>
    </section>
  </>
}
