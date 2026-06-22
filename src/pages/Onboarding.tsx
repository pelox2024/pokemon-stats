import { useNavigate } from 'react-router-dom';
import { loadDemoData } from '../lib/demoData';

// Shown on the dashboard when the app has no matches yet — guides the user
// to a first action instead of leaving them in front of an empty screen.
export function Onboarding() {
  const navigate = useNavigate();

  async function demo() {
    await loadDemoData();
    navigate('/');
  }

  return (
    <div className="onboarding">
      <div className="emoji" style={{ fontSize: '3rem' }}>👋</div>
      <h1>Bienvenue dans PokéSight</h1>
      <p className="muted">
        Créez votre premier deck, ajoutez une version, puis notez vos matchs pour comprendre vos
        performances. Tout reste en local sur votre appareil.
      </p>

      <div className="steps">
        <div className="card hover onboard-step" onClick={() => navigate('/decks')}>
          <span className="big-ico">🃏</span>
          <div>
            <h4>Créer mon premier deck</h4>
            <span className="muted small">Hydrapple, Dragapult, Gardevoir, votre brew local…</span>
          </div>
          <span className="arrow">→</span>
        </div>

        <div className="card hover onboard-step" onClick={() => navigate('/versions')}>
          <span className="big-ico">📥</span>
          <div>
            <h4>Importer une decklist</h4>
            <span className="muted small">Collez un export PTCG Live ou Limitless.</span>
          </div>
          <span className="arrow">→</span>
        </div>

        <div className="card hover onboard-step" onClick={demo}>
          <span className="big-ico">✨</span>
          <div>
            <h4>Charger les données de démonstration</h4>
            <span className="muted small">4 decks et des matchs d’exemple pour explorer l’app.</span>
          </div>
          <span className="arrow">→</span>
        </div>
      </div>
    </div>
  );
}
