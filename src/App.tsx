import { HashRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './store/AppContext';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { AddMatch } from './pages/AddMatch';
import { History } from './pages/History';
import { Decks } from './pages/Decks';
import { DeckVersions } from './pages/DeckVersions';
import { Matchups } from './pages/Matchups';
import { TestSessions } from './pages/TestSessions';
import { CardSearch } from './pages/CardSearch';
import { Insights } from './pages/Insights';
import { ExportImport } from './pages/ExportImport';
import { Settings } from './pages/Settings';

// HashRouter keeps deep links working on static hosts (e.g. Vercel) with no
// server-side routing configuration.
export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="add" element={<AddMatch />} />
            <Route path="history" element={<History />} />
            <Route path="decks" element={<Decks />} />
            <Route path="versions" element={<DeckVersions />} />
            <Route path="matchups" element={<Matchups />} />
            <Route path="sessions" element={<TestSessions />} />
            <Route path="cards" element={<CardSearch />} />
            <Route path="insights" element={<Insights />} />
            <Route path="export" element={<ExportImport />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </HashRouter>
    </AppProvider>
  );
}
