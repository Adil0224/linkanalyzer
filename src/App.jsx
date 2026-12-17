import { HashRouter, Link, NavLink, Route, Routes } from 'react-router-dom'
import { ExternalLink, Moon, ScanSearch, Sun } from 'lucide-react'
import { AppProvider, useAppContext } from './AppContext.jsx'
import { BatchPage } from './pages/BatchPage.jsx'
import { CheckPage } from './pages/CheckPage.jsx'
import { RulesPage } from './pages/RulesPage.jsx'
import { useReferenceData } from './useReferenceData.js'

function Header() {
  const { theme, toggleTheme } = useAppContext()
  return <header className="topbar">
    <Link className="brand" to="/" aria-label="LinkLens — главная">
      <span className="brand-mark"><ScanSearch size={19} aria-hidden="true" /></span>
      <span>link<span className="brand-accent">lens</span></span>
    </Link>
    <div className="top-note"><span className="live-dot" />Локальная проверка <span className="top-divider">·</span> адреса не отправляются
    </div>
    <nav className="main-nav" aria-label="Главная навигация">
      <NavLink to="/" end>Проверка</NavLink>
      <NavLink to="/batch">Пакетный анализ</NavLink>
      <NavLink to="/rules">Справочник</NavLink>
    </nav>
    <div className="header-actions">
      <button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}>
        {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
        <span>{theme === 'dark' ? 'Светлая' : 'Тёмная'}</span>
      </button>
      <a className="github-link" href="https://github.com/Adil0224/linkanalyzer" target="_blank" rel="noopener noreferrer">
        GitHub <ExternalLink size={14} aria-hidden="true" />
      </a>
    </div>
  </header>
}

function Footer() {
  return <footer>
    <span><b>LinkLens</b> <span className="footer-sep">·</span> Учебный проект по цифровой безопасности</span>
    <span className="footer-right"><span className="live-dot" />Анализ выполняется на вашем устройстве</span>
  </footer>
}

function AppRoutes({ reference }) {
  const { theme } = useAppContext()
  return <div id="top" className="app-shell" data-theme={theme}>
    <Header />
    <main>
      <Routes>
        <Route path="/" element={<CheckPage reference={reference} />} />
        <Route path="/batch" element={<BatchPage reference={reference} />} />
        <Route path="/rules" element={<RulesPage reference={reference} />} />
        <Route path="*" element={<section className="panel not-found"><span className="eyebrow">404</span><h1>Такого раздела нет</h1><p>Откройте проверку ссылки или справочник правил.</p><Link className="analyze-button inline-action" to="/">На главную</Link></section>} />
      </Routes>
    </main>
    <Footer />
  </div>
}

export default function App() {
  const reference = useReferenceData()
  return <HashRouter>
    <AppProvider>
      <AppRoutes reference={reference} />
    </AppProvider>
  </HashRouter>
}
