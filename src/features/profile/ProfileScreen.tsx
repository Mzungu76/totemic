/**
 * Profilo: volto e soprannome, grado e punteggio, opzioni del gioco, «Come si gioca», condividi e installa.
 * Si apre dalla voce Profilo della barra in basso (le opzioni non hanno più una pagina a parte).
 */
import { useRef, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { InstallButton } from '../../app/InstallButton';
import { CampStage } from '../../components/CampStage';
import { Modal } from '../../components/Modal';
import { NIcon, Segmented, TabBar } from '../../components/night';
import { gradeOf } from '../../domain/progress/rules';
import { canVibrate } from '../../services/haptics';
import { systemPrefersReducedMotion, type AnimationSpeed } from '../../services/settings';
import { PlaySheet } from '../home/PlaySheet';
import { subscribePremium, usePremium } from '../../services/account';
import { applyBackup, backupFileName, BACKUP_MAX_BYTES, buildBackup, parseBackup, summarize, type Backup } from '../../services/backup';
import { myScore, useProgress } from '../progress/progressStore';
import { Face, PLAYER_FACES, ProfileModal, useHasProfile, useProfile } from './profile';

const SHARE_TEXT = 'Makoka: il gioco dei totem. Sei tu il migliore sciamano?';

export function ProfileScreen() {
  const { settings, updateSettings, toast, go } = useApp();
  const profile = useProfile();
  const hasProfile = useHasProfile();
  const pr = useProgress();
  const { grade } = gradeOf(pr.total);
  const score = myScore(pr);
  const premium = usePremium();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const exportData = () => {
    const blob = new Blob([JSON.stringify(buildBackup(window.localStorage))], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName();
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Copia salvata: tienila al sicuro');
  };
  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > BACKUP_MAX_BYTES) return toast('Questo file non è una copia di Makoka');
    const r = parseBackup(await f.text());
    if (r.ok) setPending(r.backup);
    else toast(r.error);
  };
  const restore = () => {
    if (!pending) return;
    const r = applyBackup(window.localStorage, pending);
    if (!r.ok) {
      setPending(null);
      return toast(r.error);
    }
    window.location.reload(); // i dati si rileggono da capo
  };
  const [editing, setEditing] = useState(false);
  const [play, setPlay] = useState(false);
  const reducedEffective = settings.reducedMotion ?? systemPrefersReducedMotion();
  const share = () => {
    const url = window.location.origin;
    if (typeof navigator.share === 'function') void navigator.share({ title: 'Makoka', text: SHARE_TEXT, url }).catch(() => undefined);
    else void navigator.clipboard?.writeText(`${SHARE_TEXT} ${url}`).then(() => toast('Link copiato'), () => toast('Non riesco a copiare il link'));
  };
  const opt = (label: string, ctl: React.ReactNode, hint?: string) => (
    <div className="n-set">
      <span className="n-lbl">{label}</span>
      {ctl}
      {hint && <p className="n-set__hint">{hint}</p>}
    </div>
  );
  return (
    <main className="mscreen" data-testid="settings">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(4,12,16,.62)' }} />
      <div className="n-page">
        <div className="n-page__in">
          <h1 className="n-page__title">Profilo</h1>

          <section className="n-card n-glass" aria-label="Il tuo profilo">
            <div className="n-me">
              <Face src={PLAYER_FACES[profile.face].src} size={68} />
              <div>
                <b data-testid="profile-name">{profile.nick}</b>
                <small>
                  {grade.name} · {score.toLocaleString('it-IT')} punti
                </small>
              </div>
              <button type="button" className="n-round" aria-label={`Cambia volto e soprannome (ora: ${profile.nick})`} onClick={() => setEditing(true)} data-testid="open-profile">
                <NIcon name="pencil" size={20} />
              </button>
            </div>
            {!hasProfile && (
              <button type="button" className="n-cta n-cta--gold" onClick={() => setEditing(true)} data-testid="settings-profile">
                Scegli nome e volto
              </button>
            )}
          </section>

          <section className="n-card n-glass" aria-label="I tuoi dati" data-testid="profile-data" data-premium={premium ? 'true' : 'false'}>
            <span className="n-lbl">{premium ? 'Iscritto' : 'Visitatore'}</span>
            {premium ? (
              <p className="n-set__hint">Sei in classifica e puoi sfidare altri giocatori. La tua bravura ufficiale è salvata sul server.</p>
            ) : (
              <>
                <p className="n-set__hint">
                  I tuoi progressi sono salvati solo su questo telefono: se cancelli i dati del sito li perdi. Iscriviti per sfidare altri giocatori ed entrare nella classifica ufficiale.
                </p>
                <button type="button" className="n-btn" onClick={() => void subscribePremium().then((r) => toast(r.ok ? 'Sei iscritto' : r.error))} data-testid="profile-subscribe">
                  <NIcon name="globe" size={18} /> Iscriviti
                </button>
              </>
            )}
            <div className="n-end__row" style={{ marginTop: 8 }}>
              <button type="button" className="n-btn" onClick={exportData} data-testid="backup-export">
                Salva i miei dati
              </button>
              <button type="button" className="n-btn" onClick={() => fileRef.current?.click()} data-testid="backup-import">
                Ripristina da file
              </button>
              <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => void pickFile(e)} data-testid="backup-file" />
            </div>
            <p className="n-set__hint">Il file contiene anche il tuo accesso: tienilo come una password.</p>
          </section>

          {pending && (
            <Modal title="Ripristinare i dati?" onClose={() => setPending(null)}>
              {(() => {
                const sm = summarize(pending);
                return (
                  <div data-testid="backup-summary" style={{ display: 'grid', gap: 10 }}>
                    <h2 className="n-d" style={{ margin: 0 }}>Ripristinare i dati?</h2>
                    <p className="n-set__hint">
                      Copia di {sm.nick ?? 'un giocatore'} · {sm.points.toLocaleString('it-IT')} punti{sm.date ? ` · salvata il ${sm.date}` : ''}. Sostituisce i dati di questo telefono.
                    </p>
                    <button type="button" className="n-cta" onClick={restore} data-testid="backup-confirm">
                      RIPRISTINA
                    </button>
                    <button type="button" className="n-btn" onClick={() => setPending(null)} data-testid="backup-cancel">
                      Annulla
                    </button>
                  </div>
                );
              })()}
            </Modal>
          )}

          <section className="n-card n-glass" aria-label="Opzioni">
            <span className="n-d" style={{ fontSize: '1.3rem' }}>
              Opzioni
            </span>
            {opt(
              'Velocità delle rotazioni',
              <Segmented<AnimationSpeed>
                id="speed"
                label="Velocità delle rotazioni"
                value={settings.animationSpeed}
                onChange={(v) => updateSettings({ animationSpeed: v })}
                options={[
                  ['normal', 'Normale'],
                  ['fast', 'Veloce'],
                  ['instant', 'Istantanea'],
                ]}
              />,
            )}
            {opt(
              'Suoni',
              <Segmented<boolean>
                id="sound"
                label="Suoni"
                value={settings.sound}
                onChange={(v) => updateSettings({ sound: v })}
                options={[
                  [true, 'Sì'],
                  [false, 'No'],
                ]}
              />,
            )}
            {opt(
              'Musica',
              <Segmented<boolean>
                id="music"
                label="Musica"
                value={settings.music}
                onChange={(v) => updateSettings({ music: v })}
                options={[
                  [true, 'Sì'],
                  [false, 'No'],
                ]}
              />,
            )}
            {opt(
              'Riduci animazioni',
              <Segmented<boolean | null>
                id="motion"
                label="Riduci animazioni"
                value={settings.reducedMotion}
                onChange={(v) => updateSettings({ reducedMotion: v })}
                options={[
                  [null, 'Auto'],
                  [true, 'Sì'],
                  [false, 'No'],
                ]}
              />,
              reducedEffective ? 'Ora: animazioni ridotte, senza fulmini né scosse.' : 'Ora: animazioni complete.',
            )}
            {opt(
              'Vibrazione',
              <Segmented<boolean>
                id="vibration"
                label="Vibrazione"
                value={settings.vibration}
                onChange={(v) => updateSettings({ vibration: v })}
                options={[
                  [true, 'Sì'],
                  [false, 'No'],
                ]}
              />,
              canVibrate() ? 'Un colpetto quando due teste si allineano e a fine partita.' : 'Questo telefono non vibra: l’opzione vale sui telefoni che lo fanno.',
            )}
          </section>

          <section className="n-card n-glass" style={{ gap: 0, paddingTop: 6, paddingBottom: 6 }} aria-label="Altro">
            <button type="button" className="n-row" onClick={() => go('learn')} data-testid="profile-help">
              <span className="n-row__ico">
                <NIcon name="book" size={20} />
              </span>
              <span>Come si gioca</span>
              <NIcon name="chev" size={18} />
            </button>
            <button type="button" className="n-row" onClick={share} data-testid="home-share">
              <span className="n-row__ico">
                <NIcon name="share" size={20} />
              </span>
              <span>Invita a giocare</span>
              <NIcon name="chev" size={18} />
            </button>
            <InstallButton
              row={
                <>
                  <span className="n-row__ico">
                    <NIcon name="download" size={20} />
                  </span>
                  <span>Installa l’app</span>
                  <NIcon name="chev" size={18} />
                </>
              }
            />
          </section>

          <p className="n-foot" data-testid="home-author">
            Autore: D. Mansetti
          </p>
          <p className="n-foot" style={{ marginTop: -10 }}>
            MAKOKA v{__APP_VERSION__} · versione {__BUILD_ID__} · funziona anche senza rete dopo il primo caricamento.
          </p>
        </div>
      </div>
      <TabBar active="profile" onPlay={() => setPlay(true)} profileDot={!hasProfile} />
      {play && (
        <PlaySheet onClose={() => setPlay(false)} />
      )}
      {editing && <ProfileModal onClose={() => setEditing(false)} />}
    </main>
  );
}
