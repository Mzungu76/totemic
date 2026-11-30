/**
 * Makoka online: atrio (stanza privata con codice, «Trova avversario»), sala d'attesa e partita.
 * Il gioco vero è lo stesso della partita locale (`Play`): qui arriva solo lo stato dal server.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { HEIGHTS, MAX_BLOCKS, type IMove, type IState } from '../../domain/interlock/model';
import { derive } from '../../online/derive';
import { MatchClient, forgetRoom } from '../../client/matchClient';
import { PROTOCOL_VERSION, ROOM_CODE_RE, type CreateRoomResponse, type Fmt, type MatchConfig, type MatchView, type QueueServerMsg } from '../../online/protocol';
import { stepDuration, systemPrefersReducedMotion } from '../../services/settings';
import { ChooseStage, PrepStage } from '../incastro/PieStages';
import { readJSON, writeJSON } from '../../services/localStorage';
import { Play, type RemotePlay } from '../incastro/IncastroScreen';
import { MButton, MIconButton } from '../incastro/ui';
import { PLAYER_FACES, getProfile, useProfile } from '../profile/profile';
import { dateKeyOf } from '../../domain/interlock/puzzle';
import { awardMessage, awardSeries, getProgress } from '../progress/progressStore';

const HEIGHT_KEY = 'totem.incastro.height.v1';
const FMT_KEY = 'totem.incastro.fmt.v1';
const PIE_KEY = 'totem.online.pie.v1';
const HEIGHT_LABEL: Record<number, string> = { 3: 'lampo', 4: 'veloce', 5: 'media', 6: 'completo' };

/** Il codice stanza dall'indirizzo (#/online/ABCDE), o null. */
function useRoomFromHash(): string | null {
  const hash = useSyncExternalStore(
    (cb) => {
      window.addEventListener('hashchange', cb);
      return () => window.removeEventListener('hashchange', cb);
    },
    () => window.location.hash,
    () => '',
  );
  const m = hash.match(/^#\/online\/([A-Za-z0-9]{5})/);
  const code = m ? m[1].toUpperCase() : null;
  return code && ROOM_CODE_RE.test(code) ? code : null;
}

const goRoom = (code: string) => {
  window.location.hash = `#/online/${code}`;
};
const goHub = () => {
  window.location.hash = '#/online';
};

export function OnlineScreen() {
  const code = useRoomFromHash();
  return code ? <RoomScreen key={code} code={code} /> : <Hub />;
}

// ───────────────────────────── Atrio ─────────────────────────────

function Hub() {
  const { go } = useApp();
  const [height, setHeight] = useState<number>(() => {
    const h = readJSON<number>(HEIGHT_KEY, MAX_BLOCKS);
    return (HEIGHTS as readonly number[]).includes(h) ? h : MAX_BLOCKS;
  });
  const [fmt, setFmt] = useState<Fmt>(() => (readJSON<string>(FMT_KEY, 'bo3') === 'single' ? 'single' : 'bo3'));
  const [pie, setPie] = useState<boolean>(() => readJSON<boolean>(PIE_KEY, false) === true);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'create' | 'queue' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const queue = useRef<WebSocket | null>(null);
  // dopo un po' senza nessuno in coda si propone di invitare un amico
  useEffect(() => {
    if (busy !== 'queue') return;
    const t = setTimeout(() => setSlow(true), 20_000);
    return () => clearTimeout(t);
  }, [busy]);
  const config: MatchConfig = { height, fmt, pie };

  const remember = () => {
    writeJSON(HEIGHT_KEY, height);
    writeJSON(FMT_KEY, fmt);
    writeJSON(PIE_KEY, pie);
  };

  const create = async () => {
    remember();
    setBusy('create');
    setError(null);
    try {
      const res = await fetch('/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ config }) });
      if (!res.ok) throw new Error(String(res.status));
      const { room } = (await res.json()) as CreateRoomResponse;
      goRoom(room);
    } catch {
      setError('Non riesco a creare la stanza. Controlla la connessione e riprova.');
      setBusy(null);
    }
  };

  const stopQueue = useCallback(() => {
    const q = queue.current;
    queue.current = null;
    if (q) {
      try {
        q.send(JSON.stringify({ t: 'cancel' }));
      } catch {
        /* già chiusa */
      }
      q.close();
    }
  }, []);
  useEffect(() => stopQueue, [stopQueue]);

  const search = () => {
    remember();
    setSlow(false);
    setBusy('queue');
    setError(null);
    const ws = new WebSocket(`${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/api/queue/ws`);
    queue.current = ws;
    ws.onopen = () => ws.send(JSON.stringify({ t: 'join', v: PROTOCOL_VERSION, config, profile: { ...getProfile(), rating: getProgress().rating.rating } }));
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data as string) as QueueServerMsg;
      if (m.t === 'matched') {
        queue.current = null;
        goRoom(m.room);
      } else if (m.t === 'error') {
        setError(m.message);
        setBusy(null);
      }
    };
    ws.onclose = () => {
      if (queue.current === ws) {
        queue.current = null;
        setBusy((b) => (b === 'queue' ? null : b));
        setError((e) => e ?? 'Collegamento perso. Riprova.');
      }
    };
  };

  const cleaned = code.trim().toUpperCase();
  const validCode = ROOM_CODE_RE.test(cleaned);

  return (
    <main className="mscreen" data-testid="online">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(7,14,26,.6)' }} />
      <div className="mtop">
        <MIconButton icon="back" label="Indietro" onClick={() => (stopQueue(), go('home'))} data-testid="online-back" />
        <span className="mpill">Gioca online</span>
        <span style={{ width: 40 }} aria-hidden />
      </div>
      <div className="mscroll" style={{ zIndex: 10 }}>
        <div className="mpanel mcol" style={{ padding: '14px 12px' }}>
          <h1 className="mh1">Sfida un altro sciamano</h1>
          <div className="mlbl" style={{ margin: 0 }}>Altezza del totem</div>
          <div className="mtokens" role="radiogroup" aria-label="Altezza del totem">
            {HEIGHTS.map((h) => (
              <button key={h} type="button" role="radio" aria-checked={height === h} className={`mtoken mmode ${height === h ? 'on' : ''}`} onClick={() => setHeight(h)} data-testid={`o-height-${h}`} disabled={busy !== null} style={{ width: 'auto', flex: 1, borderRadius: 16 }}>
                <b>{h}</b>
                <small>{HEIGHT_LABEL[h]}</small>
              </button>
            ))}
          </div>
          <div className="mlbl" style={{ margin: 0 }}>Formato</div>
          <div className="mtokens" role="radiogroup" aria-label="Formato">
            {([['bo3', 'Meglio di tre'], ['single', 'Partita singola']] as const).map(([f, name]) => (
              <button key={f} type="button" role="radio" aria-checked={fmt === f} className={`mtoken wide ${fmt === f ? 'on' : ''}`} onClick={() => setFmt(f)} data-testid={`o-fmt-${f}`} disabled={busy !== null}>
                {name}
              </button>
            ))}
          </div>

          <div className="mlbl" style={{ margin: 0 }}>Chi inizia</div>
          <div className="mtokens" role="radiogroup" aria-label="Chi inizia">
            {([[false, 'A sorte'], [true, 'Regola della torta']] as const).map(([v, name]) => (
              <button key={name} type="button" role="radio" aria-checked={pie === v} className={`mtoken wide ${pie === v ? 'on' : ''}`} onClick={() => setPie(v)} data-testid={v ? 'o-pie-on' : 'o-pie-off'} disabled={busy !== null}>
                {name}
              </button>
            ))}
          </div>
          {pie && <p className="msub" style={{ margin: 0, textAlign: 'center' }}>Uno prepara il totem, l'altro sceglie se iniziare.</p>}

          {busy === 'queue' ? (
            <div className="onl__wait" data-testid="queue-waiting" role="status">
              <span className="onl__spin" aria-hidden />
              <b>Cerco un avversario…</b>
              <small>Con le stesse scelte: totem da {height} blocchi, {fmt === 'bo3' ? 'meglio di tre' : 'partita singola'}{pie ? ', regola della torta' : ''}.</small>
              {slow && (
                <p className="onl__slow" data-testid="queue-slow">
                  Per ora non c'è nessuno in coda. Invita un amico: crea una stanza e mandagli il link.
                </p>
              )}
              {slow && (
                <MButton tone="gld" small onClick={() => (stopQueue(), void create())} data-testid="queue-invite">
                  Crea una stanza e invita
                </MButton>
              )}
              <MButton small onClick={() => (stopQueue(), setSlow(false), setBusy(null))} data-testid="queue-cancel">
                Annulla
              </MButton>
            </div>
          ) : (
            <>
              <MButton tone="pri" onClick={search} disabled={busy !== null} data-testid="queue-start" style={{ fontSize: '1.2rem' }}>
                Trova avversario
              </MButton>
              <div className="onl__or">oppure gioca con un amico</div>
              <MButton tone="gld" onClick={create} disabled={busy !== null} data-testid="room-create">
                Crea una stanza
              </MButton>
              <form
                className="onl__join"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (validCode) goRoom(cleaned);
                }}
              >
                <label>
                  <span>Hai un codice?</span>
                  <input id="room-code" data-testid="room-code" value={code} maxLength={5} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABCDE" onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
                </label>
                <MButton type="submit" small disabled={!validCode} data-testid="room-join">
                  Entra
                </MButton>
              </form>
            </>
          )}
          {error && (
            <p className="onl__err" role="alert" data-testid="online-error">
              {error}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}

// ───────────────────────────── Stanza ─────────────────────────────

function RoomScreen({ code }: { code: string }) {
  const { settings } = useApp();
  const profile = useProfile();
  const client = useMemo(() => new MatchClient({ room: code, profile: { ...profile, rating: getProgress().rating.rating }, storage: safeStorage() }), [code]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => client.close(), [client]);
  const st = useSyncExternalStore(client.subscribe, client.getState);
  const leave = useCallback(() => {
    forgetRoom(code, safeStorage());
    client.close();
    goHub();
  }, [client, code]);

  const shell = (children: React.ReactNode) => (
    <main className="mscreen" data-testid="online-room" data-status={st.status} data-phase={st.view?.phase ?? ''}>
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(7,14,26,.6)' }} />
      <div className="mtop">
        <MIconButton icon="back" label="Salta fuori dalla stanza" onClick={leave} data-testid="room-leave" />
        <span className="mpill">Stanza {code}</span>
        <span style={{ width: 40 }} aria-hidden />
      </div>
      <div className="mscroll" style={{ zIndex: 10 }}>
        <div className="mpanel mcol onl__room" style={{ padding: '18px 14px' }}>
          {children}
        </div>
      </div>
    </main>
  );

  if (st.status === 'failed') {
    return shell(
      <>
        <h1 className="mh1">Non posso entrare</h1>
        <p className="onl__err" role="alert" data-testid="room-error">
          {st.error}
        </p>
        <MButton tone="pri" onClick={leave}>
          Torna all'atrio
        </MButton>
      </>,
    );
  }
  const view = st.view;
  if (!view || st.seat < 0) {
    return shell(
      <div className="onl__wait" role="status">
        <span className="onl__spin" aria-hidden />
        <b>Mi collego…</b>
      </div>,
    );
  }
  if (view.phase === 'closed') {
    return shell(
      <>
        <h1 className="mh1">Stanza chiusa</h1>
        <p className="msub" style={{ textAlign: 'center' }}>Nessuno è rimasto al tavolo.</p>
        <MButton tone="pri" onClick={leave}>
          Torna all'atrio
        </MButton>
      </>,
    );
  }
  if (view.phase === 'waiting') {
    return shell(<Waiting code={code} view={view} />);
  }
  if ((view.phase === 'preparing' || view.phase === 'choosing') && view.pending) {
    return <PieRoom client={client} seat={st.seat} view={view} onLeave={leave} />;
  }
  if (!view.game) {
    return shell(<Waiting code={code} view={view} />);
  }
  return <OnlinePlay key={view.game.id} client={client} seat={st.seat} reconnecting={st.status !== 'open'} onLeave={leave} settings={settings} />;
}

/** Regola della torta online: chi prepara edita il totem, l'altro aspetta; poi sceglie chi inizia. */
function PieRoom({ client, seat, view, onLeave }: { client: MatchClient; seat: number; view: MatchView; onLeave: () => void }) {
  const { settings } = useApp();
  const reduced = settings.reducedMotion ?? systemPrefersReducedMotion();
  const stepMs = stepDuration(settings) * 2.2;
  const pending = view.pending!;
  const me = view.seats[seat]!;
  const opp = view.seats[1 - seat];
  const oppName = opp?.profile.nick ?? 'Avversario';
  const oppFace = PLAYER_FACES[opp?.profile.face ?? 11].src;
  const meFace = PLAYER_FACES[me.profile.face].src;
  const iPrepare = pending.preparer === seat;
  const stageKey = `${view.series.game}-${view.series.wins.join('')}-${view.phase}`;
  if (view.phase === 'preparing') {
    if (iPrepare) {
      return <PrepStage key={stageKey} initial={pending.o} reduced={reduced} stepMs={stepMs} chooserName={oppName} chooserFace={oppFace} onReady={(o) => client.setup(o)} onBack={onLeave} />;
    }
    // l'altro prepara: si vede il totem che cambia? No: si aspetta e basta
    return <ChooseStage key={stageKey} o={pending.o} reduced={reduced} stepMs={0} preparerName={oppName} preparerFace={oppFace} chooserName={me.profile.nick} waiting waitingText={`${oppName} sta preparando il totem…`} />;
  }
  if (iPrepare) {
    return <ChooseStage key={stageKey} o={pending.o} reduced={reduced} stepMs={0} preparerName={me.profile.nick} preparerFace={meFace} chooserName={oppName} waiting />;
  }
  return <ChooseStage key={stageKey} o={pending.o} reduced={reduced} stepMs={0} preparerName={oppName} preparerFace={oppFace} chooserName={me.profile.nick} onChoose={(first) => client.choose(first)} />;
}

function safeStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function Waiting({ code, view }: { code: string; view: NonNullable<ReturnType<MatchClient['getState']>['view']> }) {
  const link = `${window.location.origin}/#/online/${code}`;
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  return (
    <>
      <h1 className="mh1">Aspettiamo l'avversario</h1>
      <p className="msub" style={{ textAlign: 'center' }}>
        Totem da {view.config.height} blocchi · {view.config.fmt === 'bo3' ? 'meglio di tre' : 'partita singola'}
      </p>
      <div className="onl__code" data-testid="room-code-big" aria-label={`Codice della stanza: ${code.split('').join(' ')}`}>
        {code}
      </div>
      <div className="onl__wait" role="status">
        <span className="onl__spin" aria-hidden />
        <small>Manda il codice o il link a chi vuoi sfidare: la partita parte appena entra.</small>
      </div>
      <div className="onl__row">
        <MButton tone="gld" onClick={copy} data-testid="room-copy">
          {copied ? 'Link copiato' : 'Copia il link'}
        </MButton>
        {canShare && (
          <MButton onClick={() => void navigator.share({ title: 'Makoka', text: `Sfidami a Makoka! Codice stanza ${code}`, url: link }).catch(() => undefined)} data-testid="room-share">
            Condividi
          </MButton>
        )}
      </div>
    </>
  );
}

function OnlinePlay({ client, seat, reconnecting, onLeave, settings }: { client: MatchClient; seat: number; reconnecting: boolean; onLeave: () => void; settings: ReturnType<typeof useApp>['settings'] }) {
  const st = useSyncExternalStore(client.subscribe, client.getState);
  const view = st.view!;
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(false);
  const derived = useMemo(() => derive(view, seat), [view, seat]);
  const { toast } = useApp();
  // serie online finita: punti (una volta sola per serie)
  const done = view.series.done && derived !== null && derived.seriesWinner !== -1;
  useEffect(() => {
    if (!done || !derived) return;
    const a = awardSeries(`online-${client.room}-${view.series.game}`, { kind: 'online' }, derived.seriesWinner === 0, view.config.fmt === 'bo3', dateKeyOf(), view.seats[1 - seat]?.profile.rating);
    if (a.points > 0 || a.delta !== 0) toast(awardMessage(a.points, a.delta));
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const gameId = view.game!.id;
  const me = view.seats[seat]!;
  const opp = view.seats[1 - seat];

  const send = useCallback((m: IMove) => client.move(m.pos, m.steps, m.to, m.r), [client]);
  const subscribe = useCallback(
    (cb: (s: IState) => void) =>
      client.subscribe(() => {
        const s = client.getState();
        if (!s.view?.game || s.view.game.id !== gameId) return;
        const d = derive(s.view, s.seat);
        if (d) cb(d.state);
      }),
    [client, gameId],
  );
  // il «game0» con cui Play parte resta quello del primo montaggio di questa partita
  const [first] = useState(derived);
  const remote: RemotePlay = {
    names: [me.profile.nick, opp?.profile.nick ?? 'Avversario'],
    faces: [PLAYER_FACES[me.profile.face].src, PLAYER_FACES[opp?.profile.face ?? 11].src],
    send,
    subscribe,
    oppConnected: opp?.connected ?? false,
    iAmReady: view.ready[seat],
    forfeitWinner: view.forfeit && derived && derived.seriesWinner !== -1 ? derived.seriesWinner : null,
  };
  if (!derived || !first) return null;
  const sr = { fmt: view.config.fmt, wins: derived.wins, game: view.series.game, loser: null, done: view.series.done };
  const ready = () => client.ready();
  return (
    <>
      <Play
        key={gameId}
        game0={first!.state}
        initial={first!.initial}
        seed={0}
        opp={5}
        series={sr}
        onGameOver={() => undefined}
        onNext={ready}
        onRestart={ready}
        onChange={onLeave}
        onHome={onLeave}
        help={help}
        setHelp={setHelp}
        menu={menu}
        setMenu={setMenu}
        settings={settings}
        remote={remote}
      />
      {(reconnecting || (opp && !opp.connected && view.phase !== 'over')) && (
        <div className="onl__banner" role="status" data-testid="online-banner">
          {reconnecting ? 'Riconnessione…' : `${opp?.profile.nick} si è scollegato. Se non torna entro 90 secondi vinci a tavolino.`}
        </div>
      )}
    </>
  );
}

