import { useApp } from '../../app/AppContext';
import { IconButton, Button } from '../../components/Button';
import { CampBackground } from '../../components/CampBackground';
import { systemPrefersReducedMotion, type AnimationSpeed } from '../../services/settings';

export function SettingsScreen() {
  const { back, settings, updateSettings, toast } = useApp();
  const reducedEffective = settings.reducedMotion ?? systemPrefersReducedMotion();
  return (
    <main className="screen" data-testid="settings">
      <CampBackground />
      <div className="screen__content">
        <header className="topbar">
          <IconButton icon="back" label="Indietro" onClick={back} />
          <h1 className="topbar__title">Impostazioni</h1>
        </header>
        <section className="panel">
          <span className="label" id="speed">
            Velocità delle rotazioni
          </span>
          <div className="segmented" role="group" aria-labelledby="speed">
            {(
              [
                ['normal', 'Normale'],
                ['fast', 'Veloce'],
                ['instant', 'Istantanea'],
              ] as [AnimationSpeed, string][]
            ).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={settings.animationSpeed === k} onClick={() => updateSettings({ animationSpeed: k })}>
                {l}
              </button>
            ))}
          </div>
        </section>
        <section className="panel">
          <span className="label" id="motion">
            Riduci animazioni
          </span>
          <div className="segmented" role="group" aria-labelledby="motion">
            <button type="button" aria-pressed={settings.reducedMotion === null} onClick={() => updateSettings({ reducedMotion: null })}>
              Come il sistema
            </button>
            <button type="button" aria-pressed={settings.reducedMotion === true} onClick={() => updateSettings({ reducedMotion: true })}>
              Sì
            </button>
            <button type="button" aria-pressed={settings.reducedMotion === false} onClick={() => updateSettings({ reducedMotion: false })}>
              No
            </button>
          </div>
          <p className="note">Attualmente: {reducedEffective ? 'animazioni ridotte' : 'animazioni complete'}.</p>
        </section>
        <section className="panel">
          <span className="label" id="ruler">
            Numeri dei blocchi accanto al Totem
          </span>
          <div className="segmented" role="group" aria-labelledby="ruler">
            <button type="button" aria-pressed={settings.showRuler} onClick={() => updateSettings({ showRuler: true })}>
              Mostra
            </button>
            <button type="button" aria-pressed={!settings.showRuler} onClick={() => updateSettings({ showRuler: false })}>
              Nascondi
            </button>
          </div>
        </section>
        <section className="panel">
          <span className="label" id="stepsleft">
            Scatti che mancano all’allineamento
          </span>
          <div className="segmented" role="group" aria-labelledby="stepsleft">
            <button type="button" aria-pressed={settings.showStepsLeft} onClick={() => updateSettings({ showStepsLeft: true })}>
              Mostra
            </button>
            <button type="button" aria-pressed={!settings.showStepsLeft} onClick={() => updateSettings({ showStepsLeft: false })}>
              Nascondi
            </button>
          </div>
          <p className="note">Se li nascondi devi contare da solo: puoi chiedere fino a 5 scatti e la rotazione si ferma comunque all’allineamento.</p>
        </section>
        <section className="panel">
          <span className="label">Tutorial</span>
          <p className="note">Il tutorial in 4 passaggi compare all’inizio della prossima partita.</p>
          <Button
            onClick={() => {
              updateSettings({ tutorialSeen: false });
              toast('Il tutorial verrà mostrato alla prossima partita.');
            }}
          >
            Rivedi il tutorial
          </Button>
        </section>
        <p className="note note--light">MAKOKA v{__APP_VERSION__} · funziona offline dopo il primo caricamento.</p>
      </div>
    </main>
  );
}
