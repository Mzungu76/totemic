/**
 * Amici: il tuo codice amico (da mandare o condividere come link), gli inviti ricevuti, l'aggiunta con un codice e la lista
 * degli amici con chi è in linea, il punteggio della stagione e «Sfida» (crea una stanza e manda l'invito).
 * Un link #/friends/CODICE apre la schermata con il codice già pronto da aggiungere.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { NIcon, TabBar } from '../../components/night';
import { FRIEND_CODE_RE } from '../../online/protocol';
import { addFriend, dropInvite, removeFriend, syncAccount, useAccount } from '../../services/account';
import { PlaySheet } from '../home/PlaySheet';
import { Face, PLAYER_FACES, useProfile } from '../profile/profile';
import { challenge, configText, goRoom, seenText } from './challenge';

const fmt = (n: number) => n.toLocaleString('it-IT');

/** Il codice nel link (#/friends/ABC234), o null. */
function useCodeFromHash(): string | null {
  const hash = useSyncExternalStore(
    (cb) => {
      window.addEventListener('hashchange', cb);
      return () => window.removeEventListener('hashchange', cb);
    },
    () => window.location.hash,
    () => '',
  );
  const m = hash.match(/^#\/friends\/([A-Za-z0-9]{6})/);
  const c = m ? m[1].toUpperCase() : null;
  return c && FRIEND_CODE_RE.test(c) ? c : null;
}

export function FriendsScreen() {
  const { go, toast } = useApp();
  const profile = useProfile();
  const { me, offline } = useAccount();
  const linked = useCodeFromHash();
  const [code, setCode] = useState(linked ?? '');
  // un link aperto con la schermata già aperta: il codice nuovo va nel campo
  const [lastLinked, setLastLinked] = useState(linked);
  if (linked !== lastLinked) {
    setLastLinked(linked);
    if (linked) setCode(linked);
  }
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [play, setPlay] = useState(false);
  // con la schermata aperta inviti e «in linea» si aggiornano più spesso
  useEffect(() => {
    void syncAccount();
    const t = window.setInterval(() => document.visibilityState === 'visible' && void syncAccount(), 5000);
    return () => window.clearInterval(t);
  }, []);

  const mine = me?.code ?? null;
  const link = mine ? `${window.location.origin}/#/friends/${mine}` : '';
  const cleaned = code.trim().toUpperCase();
  const fromLink = linked !== null && linked !== mine && !me?.friends.some((f) => f.code === linked);

  const add = async () => {
    setBusy('add');
    setError(null);
    const r = await addFriend(cleaned);
    setBusy(null);
    if (!r.ok) return setError(r.error);
    setCode('');
    if (linked) window.history.replaceState(window.history.state, '', '#/friends');
    toast('Amico aggiunto');
  };
  const sfida = async (c: string) => {
    setBusy(c);
    setError(null);
    const r = await challenge(c);
    setBusy(null);
    if (!r.ok) return setError(r.error);
    goRoom(r.room);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast('Link copiato');
    } catch {
      toast(`Il tuo codice: ${mine}`);
    }
  };
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <main className="mscreen" data-testid="friends">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(4,12,16,.74)' }} />
      <div className="n-page n-friends">
        <div className="n-page__in">
          <header className="n-phead">
            <button type="button" className="n-round" aria-label="Indietro" onClick={() => go('home')} data-testid="friends-back">
              <span style={{ display: 'flex', transform: 'scaleX(-1)' }}>
                <NIcon name="chev" size={20} stroke={2.8} />
              </span>
            </button>
            <div>
              <h1 className="n-d">Amici</h1>
              <p className="n-muted">Sfidali quando vuoi: sono partite d'allenamento, danno esperienza ma non cambiano la classifica.</p>
            </div>
          </header>

          {me?.invites.map((inv) => (
            <section key={inv.room} className="n-card n-glass n-glass--hi n-fr-inv" data-testid={`invite-${inv.from.code}`}>
              <div className="n-fr-row">
                <Face src={PLAYER_FACES[inv.from.face % PLAYER_FACES.length].src} size={46} />
                <span className="n-fr-row__txt">
                  <b>{inv.from.nick} ti sfida!</b>
                  <small className="n-muted">{configText(inv.config)}</small>
                </span>
              </div>
              <div className="n-fr-btns">
                <button type="button" className="n-btn" onClick={() => void dropInvite(inv)}>
                  No, grazie
                </button>
                <button
                  type="button"
                  className="n-cta n-cta--gold"
                  onClick={() => {
                    void dropInvite(inv);
                    goRoom(inv.room);
                  }}
                  data-testid={`invite-play-${inv.from.code}`}
                >
                  GIOCA
                </button>
              </div>
            </section>
          ))}

          <section className="n-card n-glass n-fr-me" aria-label="Il tuo codice amico">
            <div className="n-fr-row">
              <Face src={PLAYER_FACES[profile.face].src} size={52} />
              <span className="n-fr-row__txt">
                <b className="n-d">{profile.nick}</b>
                <small className="n-muted">Il tuo codice amico</small>
              </span>
              <b className="n-d n-fr-code" data-testid="friends-code">
                {mine ?? '······'}
              </b>
            </div>
            <div className="n-fr-btns">
              <button type="button" className="n-btn" onClick={() => void copy()} disabled={!mine} data-testid="friends-copy">
                <NIcon name="link" size={18} /> Copia il link
              </button>
              {canShare && (
                <button type="button" className="n-btn" disabled={!mine} onClick={() => void navigator.share({ title: 'Makoka', text: `Aggiungimi su Makoka: il mio codice è ${mine}`, url: link }).catch(() => undefined)} data-testid="friends-share">
                  <NIcon name="share" size={18} /> Condividi
                </button>
              )}
            </div>
          </section>

          <section className={`n-card n-glass${fromLink ? ' n-glass--hi' : ''}`} aria-label="Aggiungi un amico">
            {fromLink && <p className="n-set__hint" data-testid="friends-from-link">Hai aperto il link di un amico: aggiungilo e potrete sfidarvi.</p>}
            <form
              className="n-hub__join"
              onSubmit={(e) => {
                e.preventDefault();
                if (FRIEND_CODE_RE.test(cleaned)) void add();
              }}
            >
              <label htmlFor="friend-code" className="n-muted">
                Codice amico
              </label>
              <input id="friend-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6} autoCapitalize="characters" autoComplete="off" placeholder="ABC234" data-testid="friend-input" />
              <button type="submit" className="n-btn" disabled={!FRIEND_CODE_RE.test(cleaned) || busy !== null} data-testid="friend-add">
                Aggiungi
              </button>
            </form>
            {error && (
              <p className="n-err" role="alert" data-testid="friends-error">
                {error}
              </p>
            )}
          </section>

          <span className="n-lbl">I tuoi amici{me && me.friends.length > 0 ? ` · ${me.friends.length}` : ''}</span>
          {!me && offline ? (
            <p className="n-card n-glass n-set__hint" data-testid="friends-offline">
              Gli amici hanno bisogno della connessione. Riprova quando sei in linea.
            </p>
          ) : me && me.friends.length === 0 ? (
            <p className="n-card n-glass n-set__hint" data-testid="friends-empty">
              Ancora nessun amico. Manda il tuo codice o il link a chi vuoi sfidare: quando ti aggiunge, compare qui (e tu da lui).
            </p>
          ) : (
            <ul className="n-lrows n-glass" data-testid="friends-list">
              {me?.friends.map((f) => (
                <li key={f.code} className="n-lrow n-fr-friend" data-testid={`friend-${f.code}`}>
                  <span className="n-fr-face">
                    <Face src={PLAYER_FACES[f.face % PLAYER_FACES.length].src} size={42} />
                    {f.online && <i className="n-fr-dot" aria-hidden />}
                  </span>
                  <span className="n-lrow__name">
                    {f.nick}
                    <small className={f.online ? 'n-fr-on' : undefined} data-testid={`friend-seen-${f.code}`}>
                      {seenText(f.online, f.seen)} · {fmt(f.score)}
                    </small>
                  </span>
                  {removing === f.code ? (
                    <>
                      <button type="button" className="n-btn n-fr-small" onClick={() => setRemoving(null)}>
                        Tieni
                      </button>
                      <button
                        type="button"
                        className="n-btn n-fr-small n-fr-del"
                        onClick={() => {
                          setRemoving(null);
                          void removeFriend(f.code);
                        }}
                        data-testid={`friend-remove-yes-${f.code}`}
                      >
                        Togli
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="button" className="n-btn n-fr-small n-fr-go" onClick={() => void sfida(f.code)} disabled={busy !== null} data-testid={`friend-challenge-${f.code}`}>
                        Sfida
                      </button>
                      <button type="button" className="n-round n-fr-x" aria-label={`Togli ${f.nick} dagli amici`} onClick={() => setRemoving(f.code)} data-testid={`friend-remove-${f.code}`}>
                        <NIcon name="close" size={14} stroke={2.8} />
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <TabBar active="friends" onPlay={() => setPlay(true)} />
      {play && <PlaySheet onClose={() => setPlay(false)} />}
    </main>
  );
}
