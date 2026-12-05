/**
 * Profilo del giocatore (volto e soprannome) e personaggi avversari. Il profilo vive in localStorage; i volti sono immagini
 * WebP in `src/assets/faces`: quaranta per i giocatori, quattro per i bot.
 */
import { useState, useSyncExternalStore, type CSSProperties } from 'react';
import { Modal } from '../../components/Modal';
import { checkNickname } from '../../domain/rating/nickname';
import { readJSON, writeJSON } from '../../services/localStorage';
import { MButton } from '../incastro/ui';

const faceUrls = import.meta.glob('../../assets/faces/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const urlOf = (name: string) => faceUrls[`../../assets/faces/${name}.webp`] ?? '';

export const PLAYER_FACES: readonly { id: number; src: string }[] = Array.from({ length: 40 }, (_, i) => ({ id: i, src: urlOf(`p${String(i + 1).padStart(2, '0')}`) }));

export interface BotChar {
  name: string;
  level: string;
  src: string;
}
/** Dal più facile al Maestro (stesso ordine dei livelli del motore). */
export const BOT_CHARS: readonly BotChar[] = [
  { name: 'Lepre Veloce', level: 'Facile', src: urlOf('bot-lepre') },
  { name: 'Fiume Calmo', level: 'Medio', src: urlOf('bot-fiume') },
  { name: 'Falco Notturno', level: 'Difficile', src: urlOf('bot-falco') },
  { name: 'Luna Grigia', level: 'Maestro', src: urlOf('bot-nonno') },
];
/** Il secondo giocatore sullo stesso telefono. */
export const GUEST = { name: 'Ospite', src: PLAYER_FACES[11].src };

export interface Profile {
  nick: string;
  face: number;
}
const KEY = 'totem.profile.v1';
const DEFAULT: Profile = { nick: 'Giocatore', face: 0 };
export const NICK_MAX = 14;

const clean = (p: Partial<Profile> | null): Profile => ({
  nick: (typeof p?.nick === 'string' ? p.nick.trim().slice(0, NICK_MAX) : '') || DEFAULT.nick,
  face: Number.isInteger(p?.face) && (p?.face as number) >= 0 && (p?.face as number) < PLAYER_FACES.length ? (p?.face as number) : DEFAULT.face,
});

let cache: Profile | null = null;
const listeners = new Set<() => void>();
/** Vero se il giocatore ha già scelto nome e volto (altrimenti in home lo si invita a farlo). */
export const hasSavedProfile = (): boolean => readJSON<unknown>(KEY, null) !== null;
export const getProfile = (): Profile => (cache ??= clean(readJSON<Partial<Profile> | null>(KEY, null)));
export function saveProfile(p: Profile): void {
  cache = clean(p);
  writeJSON(KEY, cache);
  listeners.forEach((l) => l());
}
/** Si aggiorna quando il profilo viene salvato per la prima volta. */
export function useHasProfile(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    hasSavedProfile,
    () => true,
  );
}

export function useProfile(): Profile {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getProfile,
    () => DEFAULT,
  );
}

/** Volto tondo con il bordo scuro del gioco. */
export function Face({ src, size = 40, alt = '', style }: { src: string; size?: number; alt?: string; style?: CSSProperties }) {
  return <img className="face" src={src} alt={alt} width={size} height={size} draggable={false} style={{ width: size, height: size, ...style }} />;
}

const NICK_PROBLEM = {
  length: `Da 3 a ${NICK_MAX} caratteri.`,
  chars: "Solo lettere, numeri, spazi e . _ ' -",
  banned: 'Questo soprannome non si può usare: scegline un altro.',
} as const;

/** Scelta del volto (40) e del soprannome. */
export function ProfileModal({ onClose }: { onClose: () => void }) {
  const cur = useProfile();
  const [nick, setNick] = useState(cur.nick);
  const [face, setFace] = useState(cur.face);
  const check = checkNickname(nick);
  // un soprannome vecchio troppo corto resta valido finché non lo si cambia; uno offensivo no
  const problem = check.ok || (nick === cur.nick && check.reason !== 'banned') ? null : NICK_PROBLEM[check.reason];
  const save = () => {
    if (problem) return;
    saveProfile({ nick, face });
    onClose();
  };
  return (
    <Modal title="Il tuo volto" onClose={onClose}>
      <form
        className="pfm"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="pfm__preview">
          <Face src={PLAYER_FACES[face].src} size={84} />
          <label className="pfm__nick">
            <span>Soprannome</span>
            <input id="profile-nick" data-testid="profile-nick" value={nick} maxLength={NICK_MAX} autoComplete="off" onChange={(e) => setNick(e.target.value)} aria-invalid={problem ? true : undefined} aria-describedby={problem ? 'profile-nick-err' : undefined} />
            {problem && (
              <small id="profile-nick-err" className="pfm__err" role="alert" data-testid="profile-nick-error">
                {problem}
              </small>
            )}
          </label>
        </div>
        <div className="pfm__grid" role="radiogroup" aria-label="Scegli il tuo volto">
          {PLAYER_FACES.map((f) => (
            <button key={f.id} type="button" role="radio" aria-checked={face === f.id} aria-label={`Volto ${f.id + 1}`} className={`pfm__face${face === f.id ? ' on' : ''}`} data-testid={`face-${f.id}`} onClick={() => setFace(f.id)}>
              <img src={f.src} alt="" width={64} height={64} draggable={false} />
            </button>
          ))}
        </div>
        <MButton tone="pri" type="submit" data-testid="profile-save" disabled={!!problem}>
          Salva
        </MButton>
      </form>
    </Modal>
  );
}
