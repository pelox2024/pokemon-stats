import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';

const NAV: Array<{ to: string; label: string; icon: string }> = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/add', label: 'Add Match', icon: '➕' },
  { to: '/history', label: 'History', icon: '🕑' },
  { to: '/decks', label: 'Decks', icon: '🃏' },
  { to: '/versions', label: 'Deck Versions', icon: '🧬' },
  { to: '/matchups', label: 'Matchups', icon: '⚔️' },
  { to: '/sessions', label: 'Test Sessions', icon: '🧪' },
  { to: '/cards', label: 'Card Search', icon: '🔍' },
  { to: '/insights', label: 'Insights', icon: '💡' },
  { to: '/export', label: 'Export / Import', icon: '📦' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
];

export function Layout() {
  const [open, setOpen] = useState(false);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <img src="/favicon.svg" className="logo" alt="" />
          <div>PokéSight</div>
        </div>
        <div style={{ padding: '0 18px 8px' }} className="faint small">
          Pokémon TCG Training Tracker
        </div>
        <nav className="nav" onClick={() => setOpen(false)}>
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          Local-first · data stays on this device.
        </div>
      </aside>

      <div
        className={`mobile-overlay ${open ? 'open' : ''}`}
        onClick={() => setOpen(false)}
      />

      <div className="main">
        <div className="topbar">
          <button className="menu-toggle" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            ☰
          </button>
          <strong>PokéSight</strong>
          <NavLink to="/add" className="btn primary sm">
            + Match
          </NavLink>
        </div>
        <div className="content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
