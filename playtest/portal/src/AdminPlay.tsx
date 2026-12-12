/** Area admin, fase 2: sessioni di gioco (regole, date, attesa per chi abbandona; i questionari hanno un calendario fisso, fase 3) e archivio delle partite fra tester. */
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api, fmtDate } from './api';

interface Rules {
  height: number;
  mode: 'lune' | 'scintilla';
  magie?: number;
  volo?: boolean;
  /** «Variante libera» (solo senza Magie): Volo e Balzo anche da allineati. */
  libera?: boolean;
  clockS?: number;
  incS?: number;
}
export interface PtSession {
  id: number;
  name: string;
  note: string;
  rules: Rules;
  startsAt: number | null;
  endsAt: number | null;
  active: boolean;
  open: boolean;
  surveyEvery: number;
  quitPenalty: boolean;
  games: number;
}
interface GameRow {
  id: number;
  session: number | null;
  room: string;
  game: number;
  origin: 'queue' | 'room';
  testers: (string | null)[];
  config: Rules;
  starter: number;
  moveCount: number;
  startedAt: number;
  endedAt: number;
  reason: 'makoka' | 'timeout' | 'resign' | 'forfeit' | 'abandon';
  winner: number;
  quitter: number | null;
  void: boolean;
  /** `tester` (stanza o coda), `spirito` o `locale` (stesso telefono): queste ultime le manda l'app. */
  opponent: 'tester' | 'spirito' | 'locale';
  botLabel: string | null;
  botParams: Record<string, number> | null;
  appVersion: string | null;
  abandoned: boolean;
}

/** Chi sedeva al posto `i`: il tester, lo spirito o l'Ospite dello stesso telefono. */
const seatName = (g: GameRow, i: number): string => g.testers[i] ?? (i === 1 && g.opponent === 'spirito' ? (g.botLabel ?? 'Spirito') : i === 1 && g.opponent === 'locale' ? 'Ospite (stesso telefono)' : '—');
const playersText = (g: GameRow): string => (g.opponent === 'tester' ? `${seatName(g, 0)} – ${seatName(g, 1)}` : `${seatName(g, 0)} contro ${seatName(g, 1)}`);
interface GameFull extends GameRow {
  moves: { pos: number; steps: number; to?: number }[];
  by: number[];
  at: number[];
  think: number[];
}

const mmss = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Le regole in breve: «Tre Lune · 6 teste · 1 Magia · senza Volo · senza orologio». */
export function rulesText(r: Rules): string {
  const out = [r.mode === 'lune' ? 'Tre Lune' : 'Scintilla', `${r.height} teste`];
  const m = r.magie ?? 3;
  out.push(m === 0 ? (r.libera ? 'variante libera (senza Magie, Volo e Balzo anche da allineati)' : 'senza Magie, apertura dal Fuoco') : `${m} ${m === 1 ? 'Magia' : 'Magie'}`);
  out.push(r.volo === false ? 'senza Volo' : 'Volo');
  if (r.clockS === 0) out.push('senza orologio');
  else out.push(`${r.clockS === undefined ? 'orologio ufficiale' : `${mmss(r.clockS * 1000)} a testa`}${r.incS !== undefined ? ` +${r.incS}s` : ''}`);
  return out.join(' · ');
}

const REASON: Record<GameRow['reason'], string> = { makoka: 'Makoka', timeout: 'Tempo finito', resign: 'Abbandona', forfeit: 'Assente', abandon: 'Lasciata a metà' };

function moveText(m: { pos: number; steps: number; to?: number }): string {
  const h = `testa ${m.pos + 1}`;
  if (m.steps >= 1) return `Ruota la ${h} di ${m.steps}`;
  if (m.steps === 0) return `Sonno sulla ${h}`;
  if (m.steps === -1) return `Rabbia sulla ${h}${m.to !== undefined ? ` (con la ${m.to + 1})` : ''}`;
  if (m.steps === -4) return `Volo dalla ${h} al posto ${(m.to ?? 0) + 1}`;
  if (m.steps === -9) return 'Passa (tempo)';
  return `Mossa ${m.steps} sulla ${h}`;
}

/** Da «aaaa-mm-ggThh:mm» (ora locale) a ms, e ritorno. */
const toLocalInput = (ms: number | null) => {
  if (!ms) return '';
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const fromLocalInput = (s: string): number | null => (s ? new Date(s).getTime() : null);

function Box({ children, testid }: { children: ReactNode; testid?: string }) {
  return (
    <section className="pt-card n-glass" data-testid={testid}>
      {children}
    </section>
  );
}

type ClockChoice = 'official' | 'none' | 'custom';
interface Draft {
  id: number | null;
  name: string;
  note: string;
  height: number;
  mode: 'lune' | 'scintilla';
  magie: number;
  volo: boolean;
  libera: boolean;
  clock: ClockChoice;
  minutes: number;
  inc: number;
  starts: string;
  ends: string;
  surveyEvery: number;
  quitPenalty: boolean;
  active: boolean;
}
const EMPTY: Draft = { id: null, name: '', note: '', height: 6, mode: 'lune', magie: 3, volo: true, libera: false, clock: 'official', minutes: 5, inc: 3, starts: '', ends: '', surveyEvery: 3, quitPenalty: true, active: false };

const draftOf = (s: PtSession): Draft => ({
  id: s.id,
  name: s.name,
  note: s.note,
  height: s.rules.height,
  mode: s.rules.mode,
  magie: s.rules.magie ?? 3,
  volo: s.rules.volo !== false,
  libera: s.rules.libera === true,
  clock: s.rules.clockS === 0 ? 'none' : s.rules.clockS === undefined ? 'official' : 'custom',
  minutes: s.rules.clockS ? Math.round(s.rules.clockS / 60) : 5,
  inc: s.rules.incS ?? 3,
  starts: toLocalInput(s.startsAt),
  ends: toLocalInput(s.endsAt),
  surveyEvery: s.surveyEvery,
  quitPenalty: s.quitPenalty,
  active: s.active,
});

const bodyOf = (d: Draft) => ({
  name: d.name,
  note: d.note,
  rules: { height: d.height, mode: d.mode, magie: d.magie, volo: d.volo, ...(d.magie === 0 && d.libera ? { libera: true } : {}), ...(d.clock === 'none' ? { clockS: 0 } : d.clock === 'custom' ? { clockS: d.minutes * 60, incS: d.inc } : {}) },
  startsAt: fromLocalInput(d.starts),
  endsAt: fromLocalInput(d.ends),
  surveyEvery: d.surveyEvery,
  quitPenalty: d.quitPenalty,
  active: d.active,
});

export function Sessions({ onGames }: { onGames: (id: number) => void }) {
  const [list, setList] = useState<PtSession[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const load = useCallback(async () => {
    const r = await api<{ sessions: PtSession[] }>('/api/pt/admin/sessions');
    if (r.ok) setList(r.data.sessions);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const save = async (d: Draft) => {
    const r = await api<{ id: number }>(d.id ? `/api/pt/admin/sessions/${d.id}` : '/api/pt/admin/sessions', bodyOf(d));
    setMsg(r.ok ? { ok: true, text: d.id ? 'Sessione salvata.' : 'Sessione creata.' } : { ok: false, text: r.message });
    if (r.ok) setDraft(null);
    await load();
  };
  const toggle = (s: PtSession) => void save({ ...draftOf(s), active: !s.active });

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));
  return (
    <>
      {msg && (
        <p className={msg.ok ? 'pt-ok' : 'pt-err'} role="status" data-testid="sessions-msg">
          {msg.text}
        </p>
      )}
      {draft ? (
        <Box testid="session-form">
          <h2>{draft.id ? `Modifica «${draft.name}»` : 'Nuova sessione'}</h2>
          <label className="pt-field">
            <span>Nome</span>
            <input type="text" value={draft.name} maxLength={80} onChange={(e) => set('name', e.target.value)} data-testid="s-name" />
          </label>
          <label className="pt-field">
            <span>Nota per i tester (facoltativa)</span>
            <input type="text" value={draft.note} maxLength={300} onChange={(e) => set('note', e.target.value)} data-testid="s-note" />
          </label>
          <div className="pt-row">
            <label className="pt-field">
              <span>Modalità</span>
              <select value={draft.mode} onChange={(e) => set('mode', e.target.value === 'scintilla' ? 'scintilla' : 'lune')} data-testid="s-mode">
                <option value="lune">Tre Lune</option>
                <option value="scintilla">Scintilla (una Luna)</option>
              </select>
            </label>
            <label className="pt-field">
              <span>Teste</span>
              <select value={draft.height} onChange={(e) => set('height', Number(e.target.value))} data-testid="s-height">
                {[4, 5, 6].map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </label>
            <label className="pt-field">
              <span>Magie a testa</span>
              <select value={draft.magie} onChange={(e) => set('magie', Number(e.target.value))} data-testid="s-magie">
                {[0, 1, 2, 3].map((h) => (
                  <option key={h} value={h}>
                    {h === 0 ? 'Nessuna (apertura dal Fuoco)' : h}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="pt-check">
            <input type="checkbox" checked={draft.volo} onChange={(e) => set('volo', e.target.checked)} data-testid="s-volo" />
            <span>Volo degli uccelli</span>
          </label>
          {draft.magie === 0 && (
            <label className="pt-check">
              <input type="checkbox" checked={draft.libera} onChange={(e) => set('libera', e.target.checked)} data-testid="s-libera" />
              <span>Variante libera (Volo e Balzo anche da animale allineato)</span>
            </label>
          )}
          <div className="pt-row">
            <label className="pt-field">
              <span>Orologio</span>
              <select value={draft.clock} onChange={(e) => set('clock', e.target.value as ClockChoice)} data-testid="s-clock">
                <option value="official">Ufficiale (dipende dalle teste)</option>
                <option value="none">Senza orologio</option>
                <option value="custom">Personalizzato</option>
              </select>
            </label>
            {draft.clock === 'custom' && (
              <>
                <label className="pt-field">
                  <span>Minuti a testa</span>
                  <input type="text" inputMode="numeric" value={draft.minutes} onChange={(e) => set('minutes', Math.max(1, Math.min(60, Number(e.target.value.replace(/\D/g, '')) || 1)))} data-testid="s-minutes" />
                </label>
                <label className="pt-field">
                  <span>Secondi in più a mossa</span>
                  <input type="text" inputMode="numeric" value={draft.inc} onChange={(e) => set('inc', Math.min(60, Number(e.target.value.replace(/\D/g, '')) || 0))} data-testid="s-inc" />
                </label>
              </>
            )}
          </div>
          <div className="pt-row">
            <label className="pt-field">
              <span>Inizio (facoltativo)</span>
              <input type="datetime-local" value={draft.starts} onChange={(e) => set('starts', e.target.value)} data-testid="s-starts" />
            </label>
            <label className="pt-field">
              <span>Fine (facoltativa)</span>
              <input type="datetime-local" value={draft.ends} onChange={(e) => set('ends', e.target.value)} data-testid="s-ends" />
            </label>
          </div>
          <label className="pt-check">
            <input type="checkbox" checked={draft.quitPenalty} onChange={(e) => set('quitPenalty', e.target.checked)} data-testid="s-penalty" />
            <span>Attesa in coda per chi abbandona spesso (come nell'app: 30 secondi con due abbandoni nelle ultime dieci partite, un minuto con tre)</span>
          </label>
          <label className="pt-check">
            <input type="checkbox" checked={draft.active} onChange={(e) => set('active', e.target.checked)} data-testid="s-active" />
            <span>Attiva: i tester ci giocano (entro le date, se ci sono)</span>
          </label>
          <div className="pt-actions">
            <button type="button" className="n-cta n-cta--gold" onClick={() => void save(draft)} disabled={!draft.name.trim()} data-testid="s-save">
              Salva
            </button>
            <button type="button" className="n-btn" onClick={() => setDraft(null)}>
              Annulla
            </button>
          </div>
        </Box>
      ) : (
        <button type="button" className="n-cta n-cta--gold" onClick={() => setDraft({ ...EMPTY })} data-testid="session-new">
          Nuova sessione
        </button>
      )}
      {!list ? (
        <Box>
          <p>Caricamento…</p>
        </Box>
      ) : list.length === 0 ? (
        <Box testid="sessions-empty">
          <p>Nessuna sessione. Senza sessioni i tester giocano fra loro con le regole ufficiali; crea una sessione per provare regole diverse.</p>
        </Box>
      ) : (
        list.map((s) => (
          <section key={s.id} className="pt-card n-glass pt-tester" data-testid={`session-${s.id}`}>
            <header>
              <b>{s.name}</b>
              <span className={`pt-badge pt-badge--${s.open ? 'approved' : s.active ? 'pending' : 'blocked'}`}>{s.open ? 'Aperta' : s.active ? 'Attiva, fuori dalle date' : 'Spenta'}</span>
            </header>
            <p data-testid="session-rules">{rulesText(s.rules)}</p>
            {s.note && <small>{s.note}</small>}
            <div className="pt-meta">
              <span>
                Dal <b>{fmtDate(s.startsAt)}</b> al <b>{fmtDate(s.endsAt)}</b>
              </span>
              <span>
                Attesa per chi abbandona: <b>{s.quitPenalty ? 'sì' : 'no'}</b>
              </span>
              <span>
                Partite: <b>{s.games}</b>
              </span>
            </div>
            <div className="pt-actions">
              <button type="button" className="n-btn" onClick={() => setDraft(draftOf(s))} data-testid="session-edit">
                Modifica
              </button>
              <button type="button" className="n-btn" onClick={() => toggle(s)} data-testid="session-toggle">
                {s.active ? 'Spegni' : 'Attiva'}
              </button>
              <button type="button" className="n-btn" onClick={() => onGames(s.id)} data-testid="session-games">
                Partite
              </button>
            </div>
          </section>
        ))
      )}
    </>
  );
}

export function Games({ session, onSession }: { session: number | null; onSession: (id: number | null) => void }) {
  const [sessions, setSessions] = useState<PtSession[]>([]);
  const [rows, setRows] = useState<GameRow[] | null>(null);
  const [open, setOpen] = useState<GameFull | null>(null);
  useEffect(() => {
    let alive = true;
    void api<{ sessions: PtSession[] }>('/api/pt/admin/sessions').then((r) => alive && r.ok && setSessions(r.data.sessions));
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    let alive = true;
    void api<{ games: GameRow[] }>(`/api/pt/admin/games${session !== null ? `?session=${session}` : ''}`).then((r) => alive && r.ok && setRows(r.data.games));
    return () => {
      alive = false;
    };
  }, [session]);
  const show = async (id: number) => {
    const r = await api<{ game: GameFull }>(`/api/pt/admin/games/${id}`);
    if (r.ok) setOpen(r.data.game);
  };
  const name = (id: number | null) => sessions.find((s) => s.id === id)?.name ?? (id ? `#${id}` : 'Regole ufficiali');

  if (open) {
    const total = open.think.reduce((a, b) => a + b, 0);
    return (
      <Box testid="game-detail">
        <button type="button" className="n-btn" onClick={() => setOpen(null)} data-testid="game-back">
          ← Tutte le partite
        </button>
        <h2>
          Partita {open.id} · {name(open.session)}
        </h2>
        <p>{rulesText(open.config)}</p>
        <div className="pt-meta">
          <span>
            Posto 1: <b>{seatName(open, 0)}</b> · posto 2: <b>{seatName(open, 1)}</b>
          </span>
          {open.appVersion && <span>App: <b>{open.appVersion}</b></span>}
          {open.botParams && (
            <span>
              Parametri dello spirito: <b>{Object.entries(open.botParams).map(([k, v]) => `${k} ${v}`).join(', ')}</b>
            </span>
          )}
          <span>
            Inizia: <b>posto {open.starter + 1}</b>
          </span>
          <span>
            Fine: <b>{REASON[open.reason]}</b>
            {open.void ? ' (annullata)' : ''}
          </span>
          <span>
            Vince: <b>{open.winner >= 0 ? `posto ${open.winner + 1} (${open.testers[open.winner] ?? '—'})` : 'nessuno'}</b>
          </span>
          <span>
            Durata: <b>{mmss(open.endedAt - open.startedAt)}</b> · riflessione totale <b>{mmss(total)}</b>
          </span>
          <span>
            Stanza <b>{open.room}</b> ({open.origin === 'queue' ? 'dalla coda' : 'privata'}), partita {open.game}
          </span>
        </div>
        <div className="pt-scroll">
          <table className="pt-table" data-testid="game-moves">
            <thead>
              <tr>
                <th>#</th>
                <th>Chi</th>
                <th>Mossa</th>
                <th>Riflessione</th>
              </tr>
            </thead>
            <tbody>
              {open.moves.map((m, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td className="pt-nowrap">{open.by[i] !== undefined ? (open.testers[open.by[i]] ?? `posto ${open.by[i] + 1}`) : '—'}</td>
                  <td>{moveText(m)}</td>
                  <td>{open.think[i] !== undefined ? `${(open.think[i] / 1000).toFixed(1)} s` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Box>
    );
  }

  return (
    <Box testid="games">
      <h2>Archivio delle partite</h2>
      <label className="pt-field">
        <span>Sessione</span>
        <select value={session ?? ''} onChange={(e) => onSession(e.target.value ? Number(e.target.value) : null)} data-testid="games-session">
          <option value="">Tutte</option>
          <option value="0">Regole ufficiali</option>
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      {!rows ? (
        <p>Caricamento…</p>
      ) : rows.length === 0 ? (
        <p data-testid="games-empty">Nessuna partita.</p>
      ) : (
        <div className="pt-scroll">
          <table className="pt-table">
            <thead>
              <tr>
                <th>Fine</th>
                <th>Sessione</th>
                <th>Tester</th>
                <th>Mosse</th>
                <th>Durata</th>
                <th>Esito</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((g) => (
                <tr key={g.id} data-testid="game-row">
                  <td>{fmtDate(g.endedAt)}</td>
                  <td>{name(g.session)}</td>
                  <td>{playersText(g)}</td>
                  <td>{g.moveCount}</td>
                  <td>{mmss(g.endedAt - g.startedAt)}</td>
                  <td>
                    {REASON[g.reason]}
                    {g.void ? ' (annullata)' : g.winner >= 0 ? ` · vince ${seatName(g, g.winner)}` : ''}
                  </td>
                  <td>
                    <button type="button" className="n-btn" onClick={() => void show(g.id)} data-testid="game-open">
                      Mosse
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Box>
  );
}
