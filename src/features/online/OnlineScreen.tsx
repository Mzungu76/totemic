/**
 * Makoka online: atrio (stanza privata con codice, «Trova avversario»), sala d'attesa e partita.
 * Il gioco vero è lo stesso della partita locale (`Play`): qui arriva solo lo stato dal server.
 * Nella versione per i tester l'atrio propone le regole ufficiali (teste e modalità a scelta) e le sessioni aperte del playtest (le regole le decide la sessione).
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useApp } from '../../app/AppContext';
import { TESTER_BUILD } from '../../app/routes';
import { CampStage } from '../../components/CampStage';
import { HEIGHTS, MAX_BLOCKS, type IMove, type IState } from '../../domain/interlock/model';
import { derive } from '../../online/derive';
import { MatchClient, forgetRoom } from '../../client/matchClient';
import { PROTOCOL_VERSION, ROOM_CODE_RE, isRanked, searchWindow, type CreateRoomResponse, type MatchConfig, type Mode, type Profile, type QueueServerMsg } from '../../online/protocol';
import { readJSON, writeJSON } from '../../services/localStorage';
import { accountAuth, addFriend, myFriendCode, subscribePremium, syncAccount, useAccount, usePremium } from '../../services/account';
import { Play, type EndAward, type RemotePlay } from '../incastro/IncastroScreen';
import { NIcon } from '../../components/night';
import { Face, PLAYER_FACES, getProfile, useProfile } from '../profile/profile';
import { gradeOf } from '../../domain/progress/rules';
import { headToHead, headToHeadText, recordHeadToHead, useOnlineCount } from './presence';
import { dateKeyOf } from '../../domain/interlock/puzzle';
import { awardSeries, getProgress, useProgress } from '../progress/progressStore';
import type { PtSession } from '../../playtest/localGame';
import { surveyAfterGame, surveyGate } from '../../playtest/surveyGate';

const HEIGHT_KEY = 'totem.incastro.height.v1';
const MODE_KEY = 'totem.online.mode.v1';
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
  return code ? <RoomScreen key={code} code={code} /> : TESTER_BUILD ? <TesterHub /> : <Hub />;
}

// ───────────────────────────── Playtest ─────────────────────────────


/** Le regole della partita in gettoni: modalità e teste sempre, il resto solo se diverso dalle regole ufficiali. */
export function RuleChips({ config }: { config: MatchConfig }) {
  const extra: string[] = [];
  if (config.magie !== undefined && config.magie !== 3) extra.push(config.magie === 0 ? (config.libera ? 'Variante libera · senza Magie' : 'Senza Magie · apertura dal Fuoco') : `${config.magie} ${config.magie === 1 ? 'Magia' : 'Magie'}`);
  if (config.volo === false) extra.push('Senza Volo');
  if (config.clockS === 0) extra.push('Senza orologio');
  else if (config.clockS !== undefined) extra.push(`${clock(config.clockS * 1000)} a testa${config.incS ? ` +${config.incS}s` : ''}`);
  else if (config.incS !== undefined) extra.push(config.incS ? `+${config.incS}s a mossa` : 'Senza recupero');
  return (
    <>
      <span className="n-chip">{config.mode === 'lune' ? <><i className="n-moon on" aria-hidden /> Tre Lune</> : 'Scintilla'}</span>
      <span className="n-chip">{config.height} teste</span>
      {extra.map((x) => (
        <span key={x} className="n-chip" data-testid="rule-chip">
          {x}
        </span>
      ))}
    </>
  );
}

/** Atrio dei tester: carica le sessioni aperte e poi è l'atrio normale, con le regole ufficiali o quelle della sessione scelta. */
function TesterHub() {
  const { go } = useApp();
  const [data, setData] = useState<PtSession[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch('/api/pt/play', { cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<{ sessions: PtSession[] }>) : Promise.reject(new Error(String(r.status)))))
      .then((d) => alive && setData(d.sessions))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, []);
  if (data) return <Hub sessions={data} />;
  return (
    <main className="mscreen" data-testid="online">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(4,12,16,.74)' }} />
      <div className="n-page n-hub">
        <div className="n-page__in">
          <header className="n-phead">
            <button type="button" className="n-round" aria-label="Indietro" onClick={() => go('home')} data-testid="online-back">
              <BackIcon />
            </button>
            <div>
              <h1 className="n-d">Contro un tester</h1>
            </div>
          </header>
          <section className="n-card n-glass n-glass--hi" role="status" data-testid="pt-sessions">
            {!data && !error ? (
              <div className="n-room__wait">
                <span className="onl__spin" aria-hidden />
              </div>
            ) : (
              <>
                <p className="n-muted" style={{ textAlign: 'center', margin: 0 }} data-testid="pt-none">
                  Non riesco a collegarmi al playtest. Controlla la connessione e riprova. Intanto puoi allenarti contro gli spiriti.
                </p>
                <button type="button" className="n-cta" onClick={() => go('incastro')} data-testid="pt-training">
                  ALLENATI
                </button>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

// ───────────────────────────── Atrio ─────────────────────────────

/** 1.342 (anche con quattro cifre, come nella grafica). */
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function BackIcon() {
  return (
    <span style={{ display: 'flex', transform: 'scaleX(-1)' }}>
      <NIcon name="chev" size={20} stroke={2.8} />
    </span>
  );
}

/** «● 12 online» (niente, finché non si sa o se non c'è nessuno). */
export function OnlineChip({ n }: { n: number | null }) {
  if (!n) return null;
  return (
    <span className="n-chip n-online" data-testid="online-count" data-n={n} aria-label={`${n} ${n === 1 ? 'giocatore collegato' : 'giocatori collegati'}`}>
      <i aria-hidden /> {fmt(n)} online
    </span>
  );
}

function Hub({ sessions }: { sessions?: PtSession[] } = {}) {
  const { go } = useApp();
  // 0 = regole ufficiali; se c'è una sessione aperta si parte da quella (è lì che l'autore vuole partite)
  const [sid, setSid] = useState(() => sessions?.[0]?.id ?? 0);
  // solo nella build dei tester: altrimenti il ramo del playtest sparisce dalla build pubblica
  const tester = TESTER_BUILD && !!sessions;
  const session = TESTER_BUILD ? sessions?.find((x) => x.id === sid) : undefined;
  const profile = useProfile();
  const pr = useProgress();
  const rating = pr.rating.rating;
  const { grade } = gradeOf(pr.total);
  const [height, setHeight] = useState<number>(() => {
    const h = readJSON<number>(HEIGHT_KEY, MAX_BLOCKS);
    return (HEIGHTS as readonly number[]).includes(h) ? h : MAX_BLOCKS;
  });
  const [mode, setMode] = useState<Mode>(() => (readJSON<string>(MODE_KEY, 'lune') === 'scintilla' ? 'scintilla' : 'lune'));
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'create' | 'queue' | null>(null);
  const [error, setError] = useState<string | null>(null);
  // la coda contro sconosciuti è per gli iscritti (premium); il playtest ha i suoi accessi
  const premium = usePremium() || tester;
  const [joining, setJoining] = useState(false);
  const subscribe = async () => {
    setJoining(true);
    const r = await subscribePremium();
    setJoining(false);
    setError(r.ok ? null : r.error);
  };
  const [since, setSince] = useState(0);
  /** Attesa in più (chi abbandona spesso): fino a quest'ora non si viene accoppiati. */
  const [holdUntil, setHoldUntil] = useState(0);
  const [now, setNow] = useState(0);
  const queue = useRef<WebSocket | null>(null);
  const online = useOnlineCount(true, busy);
  // il cronometro della ricerca
  useEffect(() => {
    if (busy !== 'queue') return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [busy]);
  const waited = busy === 'queue' ? Math.max(0, now - since) : 0;
  const slow = waited >= 20_000;
  const config: MatchConfig = session ? session.rules : { height, mode };

  const remember = () => {
    if (session) return;
    writeJSON(HEIGHT_KEY, height);
    writeJSON(MODE_KEY, mode);
  };

  const create = async () => {
    if (TESTER_BUILD && !(await surveyGate())) return; // playtest: prima il questionario dovuto
    remember();
    setBusy('create');
    setError(null);
    try {
      const res = await fetch('/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ config, ...(session ? { session: session.id } : {}) }) });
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
    if (TESTER_BUILD) {
      void surveyGate().then((ok) => ok && startSearch()); // playtest: prima il questionario dovuto
      return;
    }
    startSearch();
  };
  const startSearch = () => {
    remember();
    const t = Date.now();
    setSince(t);
    setNow(t);
    setBusy('queue');
    setHoldUntil(0);
    setError(null);
    const ws = new WebSocket(`${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/api/queue/ws${session ? `?session=${session.id}` : ''}`);
    queue.current = ws;
    const auth = accountAuth();
    ws.onopen = () => ws.send(JSON.stringify({ t: 'join', v: PROTOCOL_VERSION, config, profile: { ...getProfile(), rating: getProgress().rating.rating }, ...(auth ? { auth } : {}) }));
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data as string) as QueueServerMsg;
      if (m.t === 'waiting' && m.delayMs) setHoldUntil(Date.now() + m.delayMs);
      else if (m.t === 'matched') {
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
  const cancel = () => {
    stopQueue();
    setBusy(null);
  };

  const cleaned = code.trim().toUpperCase();
  const validCode = ROOM_CODE_RE.test(cleaned);
  const w = searchWindow(waited);
  const me = (
    <span className="n-vs__me">
      <Face src={PLAYER_FACES[profile.face].src} size={52} />
      <span>
        <b className="n-d">{profile.nick}</b>
        <small className="n-muted">{tester ? grade.name : `${grade.name} · ${fmt(rating)}`}</small>
      </span>
    </span>
  );

  if (busy === 'queue') {
    return (
      <main className="mscreen n-search" data-testid="online">
        <CampStage />
        <div className="mdim" style={{ background: 'rgba(4,12,16,.55)' }} />
        <span className="n-search__rings" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <div className="n-search__top">
          <button type="button" className="n-round" aria-label="Annulla la ricerca" onClick={cancel} data-testid="queue-cancel">
            <NIcon name="close" size={18} stroke={2.8} />
          </button>
          <h1 className="n-d">Cerco un avversario</h1>
          <span className="n-chip" data-testid="queue-clock">
            {clock(waited)}
          </span>
        </div>
        <section className="n-search__card n-glass n-glass--hi" data-testid="queue-waiting" role="status">
          <div className="n-vs">
            {me}
            <span className="n-d n-muted n-vs__vs">vs</span>
            <span className="n-vs__unk n-d" aria-hidden>
              ?
            </span>
          </div>
          <p className="n-muted n-search__range" data-testid="queue-range">
            {session ? (
              <>
                Cerco un altro tester della sessione <b>{session.name}</b>.
              </>
            ) : tester ? (
              'Cerco un altro tester con le tue stesse scelte.'
            ) : mode === 'lune' ? (
              <>
                Cerco qualcuno tra <b>{fmt(Math.max(400, rating - w))}</b> e <b>{fmt(rating + w)}</b>. Se l’attesa si allunga, allargo un po’.
              </>
            ) : (
              'Scintilla: cerco chiunque abbia le tue stesse scelte.'
            )}
          </p>
          <div className="n-search__chips">
            <RuleChips config={config} />
            <OnlineChip n={online} />
          </div>
          {holdUntil > now && (
            <p className="n-search__slow" data-testid="queue-hold">
              Hai lasciato diverse partite di recente: aspetti ancora {Math.ceil((holdUntil - now) / 1000)} secondi prima di essere accoppiato.
            </p>
          )}
          {slow && holdUntil <= now && (
            <p className="n-search__slow" data-testid="queue-slow">
              {tester ? 'Per ora non c’è un altro tester in coda. Puoi creare una stanza e mandare il codice a un altro tester.' : 'Per ora non c’è nessuno con le tue scelte. Invita un amico: crea una stanza e mandagli il link.'}
            </p>
          )}
          <div className="n-search__btns">
            <button type="button" className="n-btn" onClick={() => (stopQueue(), void create())} data-testid="queue-invite">
              <NIcon name="link" size={18} /> {tester ? 'Crea una stanza' : 'Invita un amico'}
            </button>
            <button type="button" className="n-btn" onClick={() => (stopQueue(), go('puzzle'))} data-testid="queue-daily">
              <NIcon name="calendar" size={18} /> Del giorno
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mscreen" data-testid="online">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(4,12,16,.74)' }} />
      <div className="n-page n-hub">
        <div className="n-page__in">
          <header className="n-phead">
            <button type="button" className="n-round" aria-label="Indietro" onClick={() => (stopQueue(), go('home'))} data-testid="online-back">
              <BackIcon />
            </button>
            <div>
              <h1 className="n-d">{tester ? 'Contro un tester' : 'Gioca online'}</h1>
              <p className="n-muted">{tester ? 'Le partite restano nell’archivio del playtest.' : 'Contro un altro sciamano. La classifica conta solo le Tre Lune a 6 teste: il resto dà esperienza.'}</p>
            </div>
            <OnlineChip n={online} />
          </header>

          <section className="n-card n-glass n-glass--hi">
            {me}
            {tester && sessions!.length > 0 && (
              <div className="n-seg" role="radiogroup" aria-label="Regole">
                {[{ id: 0, name: 'Regole ufficiali' }, ...sessions!].map((x) => (
                  <button key={x.id} type="button" role="radio" aria-checked={x.id === (session?.id ?? 0)} onClick={() => setSid(x.id)} data-testid={`pt-session-${x.id}`} disabled={busy !== null}>
                    {x.name}
                  </button>
                ))}
              </div>
            )}
            {session ? (
              <>
                <div className="n-search__chips" data-testid="pt-rules" data-session={session.id}>
                  <RuleChips config={session.rules} />
                </div>
                {session.note && <p className="n-set__hint" style={{ textAlign: 'center' }}>{session.note}</p>}
              </>
            ) : (
              <>
                <div className="n-seg" role="radiogroup" aria-label="Modalità">
                  {(['lune', 'scintilla'] as const).map((m) => (
                    <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} data-testid={`o-mode-${m}`} disabled={busy !== null}>
                      {m === 'lune' ? (
                        <>
                          <i className="n-moon on" aria-hidden /> Tre Lune
                        </>
                      ) : (
                        'Scintilla · una Luna'
                      )}
                    </button>
                  ))}
                </div>
                <div className="n-seg" role="radiogroup" aria-label="Teste del totem">
                  {HEIGHTS.filter((h) => h >= 4).map((h) => (
                    <button key={h} type="button" role="radio" aria-checked={height === h} onClick={() => setHeight(h)} data-testid={`o-height-${h}`} disabled={busy !== null}>
                      {h} <small>{HEIGHT_LABEL[h]}</small>
                    </button>
                  ))}
                </div>
              </>
            )}
            {premium ? (
              <button type="button" className="n-cta" onClick={search} disabled={busy !== null} data-testid="queue-start">
                <NIcon name="globe" size={24} />
                {tester ? 'CERCA UN TESTER' : 'CERCA UN AVVERSARIO'}
              </button>
            ) : (
              <div className="n-lock" data-testid="queue-locked">
                <p className="n-set__hint" style={{ textAlign: 'center' }}>
                  Le sfide con altri giocatori contano per la classifica ufficiale: servono l'iscrizione e la tua bravura vera. Intanto puoi allenarti con gli spiriti e con gli amici.
                </p>
                <button type="button" className="n-cta" onClick={() => void subscribe()} disabled={joining} data-testid="queue-subscribe">
                  <NIcon name="globe" size={24} />
                  ISCRIVITI
                </button>
              </div>
            )}
          </section>

          <span className="n-lbl">{tester ? 'Sfida un tester' : 'Sfida un amico'}</span>
          <section className="n-card n-glass">
            <button type="button" className="n-btn n-hub__create" onClick={create} disabled={busy !== null} data-testid="room-create">
              <NIcon name="link" size={20} /> {tester ? 'Crea una stanza e manda il codice' : 'Crea una stanza e manda il link'}
            </button>
            <form
              className="n-hub__join"
              onSubmit={(e) => {
                e.preventDefault();
                if (validCode) {
                  if (TESTER_BUILD) void surveyGate().then((ok) => ok && goRoom(cleaned));
                  else goRoom(cleaned);
                }
              }}
            >
              <label htmlFor="room-code" className="n-muted">
                Hai un codice?
              </label>
              <input id="room-code" data-testid="room-code" value={code} maxLength={5} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABCDE" onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
              <button type="submit" className="n-btn" disabled={!validCode} data-testid="room-join">
                Entra
              </button>
            </form>
          </section>
          {error && (
            <p className="n-err" role="alert" data-testid="online-error">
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
  const client = useMemo(() => new MatchClient({ room: code, profile: { ...profile, rating: getProgress().rating.rating, ...(myFriendCode() ? { code: myFriendCode()! } : {}) }, auth: accountAuth(), storage: safeStorage() }), [code]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => client.close(), [client]);
  const st = useSyncExternalStore(client.subscribe, client.getState);
  const leave = useCallback(() => {
    forgetRoom(code, safeStorage());
    client.close();
    goHub();
  }, [client, code]);

  const shell = (title: string, children: React.ReactNode) => (
    <main className="mscreen" data-testid="online-room" data-status={st.status} data-phase={st.view?.phase ?? ''}>
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(4,12,16,.74)' }} />
      <div className="n-page n-room">
        <div className="n-page__in">
          <header className="n-phead">
            <button type="button" className="n-round" aria-label="Esci dalla stanza" onClick={leave} data-testid="room-leave">
              <BackIcon />
            </button>
            <div>
              <h1 className="n-d">{title}</h1>
              <p className="n-muted">Stanza {code}</p>
            </div>
          </header>
          <section className="n-card n-glass n-glass--hi n-room__card">{children}</section>
        </div>
      </div>
    </main>
  );

  if (st.status === 'failed') {
    return shell(
      'Non posso entrare',
      <>
        <p className="n-err" role="alert" data-testid="room-error">
          {st.error}
        </p>
        <button type="button" className="n-cta" onClick={leave}>
          TORNA ALL’ATRIO
        </button>
      </>,
    );
  }
  const view = st.view;
  if (!view || st.seat < 0) {
    return shell(
      'Mi collego…',
      <div className="n-room__wait" role="status">
        <span className="onl__spin" aria-hidden />
      </div>,
    );
  }
  if (view.phase === 'closed') {
    return shell(
      'Stanza chiusa',
      <>
        <p className="n-muted" style={{ textAlign: 'center', margin: 0 }}>
          Nessuno è rimasto al tavolo.
        </p>
        <button type="button" className="n-cta" onClick={leave}>
          TORNA ALL’ATRIO
        </button>
      </>,
    );
  }
  if (view.phase === 'waiting' || !view.game) return shell('Aspettiamo l’avversario', <Waiting code={code} view={view} />);
  return <OnlinePlay key={view.game.id} client={client} seat={st.seat} reconnecting={st.status !== 'open'} onLeave={leave} settings={settings} />;
}

function safeStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function Waiting({ code, view }: { code: string; view: NonNullable<ReturnType<MatchClient['getState']>['view']> }) {
  const link = `${window.location.origin}${import.meta.env.BASE_URL}#/online/${code}`;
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
      <div className="n-search__chips">
        <RuleChips config={view.config} />
      </div>
      <div className="n-room__code n-d" data-testid="room-code-big" aria-label={`Codice della stanza: ${code.split('').join(' ')}`}>
        {code}
      </div>
      <p className="n-muted n-room__hint" role="status">
        <span className="onl__spin" aria-hidden /> Manda il codice o il link a chi vuoi sfidare: si parte appena entra.
      </p>
      <div className="n-search__btns">
        <button type="button" className="n-cta n-cta--gold" onClick={copy} data-testid="room-copy">
          {copied ? 'LINK COPIATO' : 'COPIA IL LINK'}
        </button>
        {canShare && (
          <button type="button" className="n-btn" onClick={() => void navigator.share({ title: 'Makoka', text: `Sfidami a Makoka! Codice stanza ${code}`, url: link }).catch(() => undefined)} data-testid="room-share">
            <NIcon name="share" size={18} /> Condividi
          </button>
        )}
      </div>
    </>
  );
}

/** M03 «Avversario trovato»: chi sfidi, com'è finita tra voi, chi comincia. Si chiude da solo (o con un tocco). */
const INTRO_MS = 3600;
function MatchIntro({ opp, me, h2h, starterName, onDone }: { opp: Profile; me: Profile; h2h: [number, number]; starterName: string; onDone: () => void }) {
  const [left, setLeft] = useState(3);
  useEffect(() => {
    const t = setInterval(() => setLeft((n) => Math.max(1, n - 1)), INTRO_MS / 3);
    const end = setTimeout(onDone, INTRO_MS);
    return () => {
      clearInterval(t);
      clearTimeout(end);
    };
  }, [onDone]);
  const card = (p: Profile, mine: boolean) => (
    <span className={`n-intro__p${mine ? ' me' : ''}`}>
      <Face src={PLAYER_FACES[p.face % PLAYER_FACES.length].src} size={mine ? 78 : 96} />
      <b className="n-d">{p.nick}</b>
      {p.rating !== undefined && <small className="n-muted">Bravura {fmt(p.rating)}</small>}
    </span>
  );
  return (
    <div className="n-intro" role="dialog" aria-label={`Avversario trovato: ${opp.nick}`} data-testid="match-intro" onClick={onDone}>
      <span className="n-lbl">Avversario trovato</span>
      {card(opp, false)}
      <span className="n-chip" data-testid="intro-h2h">
        {headToHeadText(opp.nick, h2h)}
      </span>
      <span className="n-intro__vs n-d" aria-hidden>
        VS
      </span>
      {card(me, true)}
      <div className="n-intro__draw n-glass">
        <span>
          <small className="n-muted">Sorteggio</small>
          <b className="n-d" data-testid="intro-starter">
            {starterName === me.nick ? 'La prima Luna la cominci tu' : `La prima Luna la comincia ${starterName}`}
          </b>
        </span>
        <span className="n-intro__count n-d" aria-hidden>
          {left}
        </span>
      </div>
    </div>
  );
}

function OnlinePlay({ client, seat, reconnecting, onLeave, settings }: { client: MatchClient; seat: number; reconnecting: boolean; onLeave: () => void; settings: ReturnType<typeof useApp>['settings'] }) {
  const st = useSyncExternalStore(client.subscribe, client.getState);
  const view = st.view!;
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(false);
  const derived = useMemo(() => derive(view, seat), [view, seat]);
  const [award, setAward] = useState<EndAward | null>(null);
  const me = view.seats[seat]!;
  const opp = view.seats[1 - seat];
  // all'inizio della stanza: chi sfidi e chi comincia (non con le animazioni spente, e non ricollegandosi a metà)
  const [intro, setIntro] = useState(() => view.series.game === 1 && (view.game?.moves.length ?? 0) === 0 && settings.animationSpeed !== 'instant');
  const [h2h] = useState(() => (opp ? headToHead(opp.profile.nick, opp.profile.face) : ([0, 0] as [number, number])));
  const endIntro = useCallback(() => setIntro(false), []);
  // serie online finita: punti (una volta sola per serie) e bilancio tra voi
  const done = view.series.done && derived !== null && derived.seriesWinner !== -1;
  useEffect(() => {
    if (!done || !derived) return;
    if (TESTER_BUILD) void surveyAfterGame(); // playtest: la partita la scrive la stanza; se è scattato un questionario, la scheda di fine lo propone
    const won = derived.seriesWinner === 0;
    if (opp) recordHeadToHead(opp.profile.nick, opp.profile.face, won, `${client.room}-${view.series.game}`);
    const before = getProgress().rating.rating;
    const official = isRanked(view.config); // bravura e classifica solo con Tre Lune a 6 teste; il resto dà esperienza
    // con l'account la bravura la aggiorna il server: qui si mostra la variazione e poi ci si risincronizza
    const remote = official && accountAuth() !== null;
    const a = awardSeries(`online-${client.room}-${view.series.game}`, { kind: 'online', ranked: official }, won, view.config.mode === 'lune', dateKeyOf(), opp?.profile.rating, remote);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- il risultato arriva una volta, a serie finita
    if (a.points > 0 || a.delta !== 0) setAward({ ...a, label: official ? 'Bravura' : 'Esperienza', ...(official ? { from: before, to: before + a.delta } : {}) });
    if (remote) window.setTimeout(() => void syncAccount(), 1500);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const gameId = view.game!.id;

  const send = useCallback((m: IMove) => client.move(m.pos, m.steps, m.to), [client]);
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
  const say = useCallback((i: number) => client.say(i), [client]);
  const onSaid = useCallback((cb: (i: number) => void) => client.onSaid((who, i) => who !== seat && cb(i)), [client, seat]);
  const onNew = useCallback(() => {
    onLeave();
  }, [onLeave]);
  // a fine partita ci si può aggiungere agli amici (se l'avversario ha un account)
  const acc = useAccount().me;
  const oppCode = opp?.profile.code;
  const [added, setAdded] = useState(false);
  const isFriend = !!oppCode && !!acc?.friends.some((f) => f.code === oppCode);
  const befriend = oppCode && acc && oppCode !== acc.code && (!isFriend || added) ? { done: added || isFriend, add: () => void addFriend(oppCode).then((r) => r.ok && setAdded(true)) } : undefined;
  // il «game0» con cui Play parte resta quello del primo montaggio di questa partita
  const [first] = useState(derived);
  const remote: RemotePlay = {
    names: [me.profile.nick, opp?.profile.nick ?? 'Avversario'],
    faces: [PLAYER_FACES[me.profile.face].src, PLAYER_FACES[opp?.profile.face ?? 11].src],
    send,
    subscribe,
    oppConnected: opp?.connected ?? false,
    iAmReady: view.ready[seat],
    oppReady: view.ready[1 - seat],
    stop: derived?.stop ? { ...derived.stop, winner: derived.seriesWinner === -1 ? null : derived.seriesWinner } : null,
    clock: derived?.clock ? { ...derived.clock, since: derived.clock.since + st.skew } : null,
    resign: () => client.resign(),
    say,
    onSaid,
    onNew,
    befriend,
  };
  if (!derived || !first) return null;
  const sr = { fmt: 'single' as const, wins: derived.wins, game: view.series.game, loser: null, done: view.series.done };
  // rivincita: nel playtest prima il questionario dovuto (l'altro tester intanto aspetta)
  const ready = () => (TESTER_BUILD ? void surveyGate().then((ok) => ok && client.ready()) : client.ready());
  const starter = view.game!.starter;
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
        report={TESTER_BUILD ? { game: `${client.room}-${view.series.game}`, context: 'online:tester' } : undefined}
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
        award={award}
      />
      {intro && opp && <MatchIntro opp={opp.profile} me={me.profile} h2h={h2h} starterName={view.seats[starter]?.profile.nick ?? ''} onDone={endIntro} />}
      {(reconnecting || (opp && !opp.connected && view.phase !== 'over')) && (
        <div className="onl__banner" role="status" data-testid="online-banner">
          {reconnecting ? 'Riconnessione…' : `${opp?.profile.nick} si è scollegato. Se non torna entro 90 secondi vinci a tavolino.`}
        </div>
      )}
    </>
  );
}
