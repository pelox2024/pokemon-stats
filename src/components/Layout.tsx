import { NavLink, Outlet } from 'react-router-dom';
import { t } from '../i18n/fr';

// Primary navigation (max 5 entries) + grouped secondary links.
const PRIMARY = [
  { to: '/', label: t.nav.dashboard, icon: '◎', end: true },
  { to: '/add', label: t.nav.add, icon: '＋' },
  { to: '/decks', label: t.nav.decks, icon: '🃏' },
  { to: '/matchups', label: t.nav.matchups, icon: '⚔' },
  { to: '/insights', label: t.nav.analysis, icon: '✦' },
];

const SECONDARY = [
  { to: '/versions', label: t.nav.versions, icon: '🧬' },
  { to: '/sessions', label: t.nav.sessions, icon: '🧪' },
  { to: '/history', label: t.nav.history, icon: '🕑' },
  { to: '/cards', label: t.nav.cards, icon: '🔍' },
  { to: '/metrics', label: t.nav.metrics, icon: '📏' },
];

const BOTTOM = [
  { to: '/', label: t.nav.dashboard, icon: '◎', end: true },
  { to: '/decks', label: t.nav.decks, icon: '🃏' },
  { to: '/add', label: t.nav.add, icon: '＋', fab: true },
  { to: '/matchups', label: t.nav.matchups, icon: '⚔' },
  { to: '/insights', label: t.nav.analysis, icon: '✦' },
];

export function Layout() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img src="/favicon.svg" className="logo" alt="" />
          <span className="name">PokéSight</span>
        </div>
        <div className="brand-sub">{t.appTagline}</div>

        <nav className="nav">
          {PRIMARY.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}

          <div className="nav-label">Outils</div>
          {SECONDARY.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <NavLink to="/settings" className={({ isActive }) => (isActive ? 'active' : '')}>
            <span className="nav-icon">⚙</span>
            {t.nav.settings}
          </NavLink>
        </div>
      </aside>

      <div className="main">
        <div className="topbar">
          <div className="brand-row">
            <img src="/favicon.svg" alt="" />
            PokéSight
          </div>
          <NavLink to="/settings" className="btn ghost sm" aria-label={t.nav.settings}>
            ⚙
          </NavLink>
        </div>

        <div className="content">
          <Outlet />
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="bottom-nav">
        {BOTTOM.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `${isActive ? 'active' : ''} ${item.fab ? 'add-fab' : ''}`
            }
          >
            <span className="nav-icon">{item.icon}</span>
            {!item.fab && item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
