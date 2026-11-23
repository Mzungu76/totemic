import { useState } from 'react';
import { BOT_LEVELS } from '../../domain';
import { useApp } from '../../app/AppContext';
import { Button, IconButton } from '../../components/Button';
import { CampBackground } from '../../components/CampBackground';
import { loadCardsConfig, saveCardsConfig, type CardsConfig } from './cardsConfig';

export function CardsSetupScreen() {
  const { go } = useApp();
  const [cfg, setCfg] = useState<CardsConfig>(loadCardsConfig);
  const set = (patch: Partial<CardsConfig>) => setCfg((c) => ({ ...c, ...patch }));
  const start = () => {
    saveCardsConfig(cfg);
    go('cards');
  };
  return (
    <main className="screen" data-testid="cards-setup">
      <CampBackground />
      <div className="screen__content">
        <header className="topbar">
          <IconButton icon="back" label="Indietro" onClick={() => go('home')} />
          <h1 className="topbar__title">Carte e dado</h1>
        </header>
        <section className="panel">
          <p className="note" style={{ marginTop: 0 }}>
            <strong>Prototipo.</strong> Mazzo di teste, mano da {cfg.handSize}: si pesca <em>oppure</em> si gioca. La prima carta è il blocco da ruotare, le altre sono scatti. Un tris di teste uguali sposta un blocco in verticale. Il dado fa pagare una carta in più per muovere la testa uscita.
          </p>
        </section>
        <section className="panel">
          <span className="label" id="opp">
            Avversari
          </span>
          <div className="segmented" role="group" aria-labelledby="opp">
            {[1, 2, 3].map((n) => (
              <button key={n} type="button" aria-pressed={cfg.opponents === n} onClick={() => set({ opponents: n })} data-testid={`opp-${n}`}>
                {n}
              </button>
            ))}
          </div>
          <span className="label" id="lvl" style={{ marginTop: 10 }}>
            Livello dei bot
          </span>
          <div className="segmented" role="group" aria-labelledby="lvl">
            {BOT_LEVELS.map((l) => (
              <button key={l.level} type="button" aria-pressed={cfg.level === l.level} onClick={() => set({ level: l.level })} data-testid={`lvl-${l.level}`}>
                {l.level}
              </button>
            ))}
          </div>
          <p className="note">{BOT_LEVELS[cfg.level - 1].name}: {cfg.level >= 3 ? 'simula molte partite possibili per scegliere.' : cfg.level === 2 ? 'gioca con una regola tattica.' : 'gioca a caso.'}</p>
        </section>
        <section className="panel">
          <span className="label" id="die">
            Dado
          </span>
          <div className="segmented" role="group" aria-labelledby="die">
            {(
              [
                ['round', 'A ogni giro'],
                ['turn', 'A ogni turno'],
                ['off', 'Spento'],
              ] as const
            ).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={cfg.die === k} onClick={() => set({ die: k })} data-testid={`die-${k}`}>
                {l}
              </button>
            ))}
          </div>
          {cfg.die !== 'off' && (
            <>
              <span className="label" id="tax" style={{ marginTop: 10 }}>
                Carta in più
              </span>
              <div className="segmented" role="group" aria-labelledby="tax">
                <button type="button" aria-pressed={cfg.taxKind === 'any'} onClick={() => set({ taxKind: 'any' })}>
                  Qualsiasi testa
                </button>
                <button type="button" aria-pressed={cfg.taxKind === 'same'} onClick={() => set({ taxKind: 'same' })}>
                  Stessa testa
                </button>
              </div>
            </>
          )}
        </section>
        <section className="panel">
          <span className="label" id="swp">
            Spostamento verticale con un tris
          </span>
          <div className="segmented" role="group" aria-labelledby="swp">
            <button type="button" aria-pressed={cfg.swap} onClick={() => set({ swap: true })} data-testid="swap-on">
              Sì
            </button>
            <button type="button" aria-pressed={!cfg.swap} onClick={() => set({ swap: false })}>
              No
            </button>
          </div>
          <span className="label" id="hand" style={{ marginTop: 10 }}>
            Carte in mano
          </span>
          <div className="segmented" role="group" aria-labelledby="hand">
            {[4, 5, 6, 7].map((n) => (
              <button key={n} type="button" aria-pressed={cfg.handSize === n} onClick={() => set({ handSize: n })}>
                {n}
              </button>
            ))}
          </div>
        </section>
        <section className="panel">
          <span className="label" id="lay">
            Disposizione dello schermo
          </span>
          <div className="segmented" role="group" aria-labelledby="lay">
            {(
              [
                ['0', 'Attuale'],
                ['a', 'A'],
                ['b', 'B'],
                ['c', 'C'],
                ['d1', 'Scena 1'],
                ['d2', 'Scena 2'],
                ['d3', 'Scena 3'],
              ] as const
            ).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={cfg.layout === k} onClick={() => set({ layout: k })} data-testid={`layout-${k}`}>
                {l}
              </button>
            ))}
          </div>
          <p className="note">
            {cfg.layout === '0' && 'Come la versione precedente: la torre è piccola.'}
            {cfg.layout === 'a' && 'A · Compatta: barra unica in alto, stato sopra il Totem, mano in basso con nomi.'}
            {cfg.layout === 'b' && 'B · Mini-mano: carte piccole senza nomi, vista nel menù: il Totem è il più alto.'}
            {cfg.layout === 'c' && 'C · Mano laterale: le carte in colonna a destra, il Totem a sinistra a tutta altezza.'}
            {cfg.layout === 'd1' && 'Scena 1 · Tramonto: torre protagonista, fuoco sacro davanti, ventaglio ampio, fumetto accanto al blocco.'}
            {cfg.layout === 'd2' && 'Scena 2 · Notte: il fuoco illumina il campo, ventaglio stretto, anello di scatti attorno al blocco.'}
            {cfg.layout === 'd3' && 'Scena 3 · Radura: vista più alta sul campo, ventaglio ai lati, pulsante accanto al blocco.'}
          </p>
        </section>
        <Button variant="primary" block xl onClick={start} data-testid="cards-start">
          Gioca
        </Button>
      </div>
    </main>
  );
}
