import { lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './store/AppContext';
import { Layout } from './components/Layout';

// Route-level code splitting keeps the initial bundle light.
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const AddMatch = lazy(() => import('./pages/AddMatch').then((m) => ({ default: m.AddMatch })));
const History = lazy(() => import('./pages/History').then((m) => ({ default: m.History })));
const Decks = lazy(() => import('./pages/Decks').then((m) => ({ default: m.Decks })));
const DeckVersions = lazy(() => import('./pages/DeckVersions').then((m) => ({ default: m.DeckVersions })));
const Matchups = lazy(() => import('./pages/Matchups').then((m) => ({ default: m.Matchups })));
const TestSessions = lazy(() => import('./pages/TestSessions').then((m) => ({ default: m.TestSessions })));
const CardSearch = lazy(() => import('./pages/CardSearch').then((m) => ({ default: m.CardSearch })));
const CustomMetrics = lazy(() => import('./pages/CustomMetrics').then((m) => ({ default: m.CustomMetrics })));
const Insights = lazy(() => import('./pages/Insights').then((m) => ({ default: m.Insights })));
const ExportImport = lazy(() => import('./pages/ExportImport').then((m) => ({ default: m.ExportImport })));
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })));

function PageFallback() {
  return <div className="empty-state">Chargement…</div>;
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route
              index
              element={
                <Suspense fallback={<PageFallback />}>
                  <Dashboard />
                </Suspense>
              }
            />
            <Route path="add" element={<Suspense fallback={<PageFallback />}><AddMatch /></Suspense>} />
            <Route path="history" element={<Suspense fallback={<PageFallback />}><History /></Suspense>} />
            <Route path="decks" element={<Suspense fallback={<PageFallback />}><Decks /></Suspense>} />
            <Route path="versions" element={<Suspense fallback={<PageFallback />}><DeckVersions /></Suspense>} />
            <Route path="matchups" element={<Suspense fallback={<PageFallback />}><Matchups /></Suspense>} />
            <Route path="sessions" element={<Suspense fallback={<PageFallback />}><TestSessions /></Suspense>} />
            <Route path="cards" element={<Suspense fallback={<PageFallback />}><CardSearch /></Suspense>} />
            <Route path="metrics" element={<Suspense fallback={<PageFallback />}><CustomMetrics /></Suspense>} />
            <Route path="insights" element={<Suspense fallback={<PageFallback />}><Insights /></Suspense>} />
            <Route path="export" element={<Suspense fallback={<PageFallback />}><ExportImport /></Suspense>} />
            <Route path="settings" element={<Suspense fallback={<PageFallback />}><Settings /></Suspense>} />
          </Route>
        </Routes>
      </HashRouter>
    </AppProvider>
  );
}
