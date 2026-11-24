/** Regolamento del gioco a identità segrete: poche carte, una frase ciascuna. */
import { useState, type ReactNode } from 'react';
import { roundsFor, VALUES_LINEAR } from '../../domain/secret/model';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { loadSetup } from './matchStore';
import { MButton, MIcon, MIconButton } from './ui';

type Ico = Parameters<typeof MIcon>[0]['name'];

function Card({ icon, color, title, children }: { icon: Ico; color: string; title: string; children: ReactNode }) {
  return (
    <section className="mrcard">
      <span className="mic" style={{ background: color }}>
        <MIcon name={icon} size={24} />
      </span>
      <div>
        <h2>{title}</h2>
        <p>{children}</p>
      </div>
    </section>
  );
}

export function RulesScreen() {
  const { back, go } = useApp();
  const [mode, setMode] = useState<'identity' | 'bet'>(() => loadSetup().mode);
  const stakes = [6, 5, 4, 3, 2, 1].join(' · ');
  return (
    <main className="mscreen" data-testid="rules">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(7,22,28,.86)' }} />
      <div className="mtop">
        <MIconButton icon="back" label="Indietro" onClick={back} />
        <span className="mpill">Regole</span>
        <span style={{ width: 40 }} />
      </div>
      <div className="mscroll" style={{ zIndex: 10 }}>
        <div className="mcol">
          <div className="mtokens" role="tablist" aria-label="Modalità">
            {([['identity', 'Identità segrete'], ['bet', 'Scommessa']] as const).map(([m, name]) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} className={`mtoken wide ${mode === m ? 'on' : ''}`} onClick={() => setMode(m)} data-testid={`rules-tab-${m}`}>
                {name}
              </button>
            ))}
          </div>
          {mode === 'bet' ? (
            <>
              <div className="mpanel mbrief" data-testid="rules-bet">
                <div className="mbrief__k">IN BREVE</div>
                <p>Nessuno ha una testa. Punti in segreto su quella che pensi vincerà: prima lo fai, più vale. Accusa una testa per eliminare chi ci ha puntato.</p>
              </div>
              <Card icon="eye" color="#2F8F9D" title="1 · Punta in segreto">
                Una volta sola, all'inizio del tuo turno, gratis: scegli una testa. Nessuno sa quale, ma tutti vedono chi ha già puntato. Puoi puntare anche sulla stessa testa di un altro.
              </Card>
              <Card icon="flag" color="#D9A13B" title="2 · Aspettare costa">
                La puntata vale quanti round restano: {stakes} con sei round. Chi non punta entro la fine dei round non può vincere.
              </Card>
              <Card icon="rot" color="#E8573F" title="3 · Ruota e scambia">
                Come nell'altra modalità: ogni testa che si ferma davanti al fuoco segna, {VALUES_LINEAR.join('-')} dalla base alla cima. Le teste sono di tutti: aiuta la tua e ostacola le altre.
              </Card>
              <Card icon="acc" color="#1F5F6B" title="4 · Accusa una testa">
                Dal secondo round puoi accusare una testa (usa il turno). Se qualcuno ci ha puntato, la testa esce dal totem con i suoi punti e chi ci aveva puntato è fuori. Se nessuno ci aveva puntato, esci tu.
              </Card>
              <Card icon="crown" color="#6F8F2F" title="5 · Chi vince">
                Dopo i round c'è il finale (Nim, +3 a chi chiude per la sua testa). Vince chi ha puntato sulla testa con più punti; se sono in due, la puntata più alta. Se resta uno solo, vince subito.
              </Card>
            </>
          ) : (
            <>
          <div className="mpanel mbrief">
            <div className="mbrief__k">IN BREVE</div>
            <p>Hai una testa segreta. Fai segnare punti alla tua senza farti scoprire. Chi chiude il totem prende +3.</p>
          </div>
          <Card icon="eye" color="#2F8F9D" title="1 · La tua testa è un segreto">
            Ogni giocatore riceve una testa del totem, diversa dalle altre. I punti vanno alle teste e sono visibili a tutti: nessuno sa di chi sono.
          </Card>
          <Card icon="rot" color="#E8573F" title="2 · Ruota e segna">
            Tocchi una testa: ogni tocco aggiunge uno scatto (1–5). Ruota con i blocchi sopra. Ogni testa che si ferma davanti al fuoco segna: {VALUES_LINEAR.join('-')} punti, dalla base alla cima.
          </Card>
          <Card icon="swap" color="#9A5B34" title="3 · Scambia">
            Due blocchi vicini che guardano nella stessa direzione si possono scambiare di posto. I punti restano alle teste.
          </Card>
          <Card icon="acc" color="#1F5F6B" title="4 · Accusa">
            «Sara è il Gufo». Se hai ragione, Sara è fuori e i suoi punti spariscono. Se sbagli, sei fuori tu. Accusare usa tutto il turno.
          </Card>
          <Card icon="flag" color="#D9A13B" title="5 · Il finale">
            I round sono contati e la partita non si chiude prima. Finito l'ultimo, i blocchi allineati si bloccano e si gioca al Nim: niente punti, accuse o scambi. Chi crea l'ultimo collegamento prende +3.
          </Card>
          <Card icon="crown" color="#6F8F2F" title="6 · Chi vince">
            Vince il giocatore ancora in gioco la cui testa ha più punti. Se tutti gli altri vengono eliminati, vince lui subito.
          </Card>
            </>
          )}
          <section className="mrcard mrcard--table">
            <div>
              <h2>Quanto dura</h2>
              <table className="mtable">
                <thead>
                  <tr>
                    <th>Giocatori</th>
                    <th>Round prima del finale</th>
                  </tr>
                </thead>
                <tbody>
                  {[2, 3, 4, 5, 6].map((n) => (
                    <tr key={n}>
                      <td>{n}</td>
                      <td>{roundsFor(n)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <MButton tone="tea" onClick={() => go('tutorial')}>
            Provalo con il tutorial
          </MButton>
          <button type="button" className="mlink" onClick={() => go('rulesclassic')} data-testid="open-classic-rules">
            Regole del Nim classico
          </button>
        </div>
      </div>
    </main>
  );
}
