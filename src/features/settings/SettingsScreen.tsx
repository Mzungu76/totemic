/**
 * Opzioni, nello stesso stile del resto di Makoka: sfondo dell'accampamento, pannello di pergamena, scelte a pulsanti.
 * Restano solo le opzioni che cambiano davvero il gioco.
 */
import { useState, type ReactNode } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { canVibrate } from '../../services/haptics';
import { systemPrefersReducedMotion, type AnimationSpeed } from '../../services/settings';
import { InstallButton } from '../../app/InstallButton';
import { Face, PLAYER_FACES, ProfileModal, useProfile } from '../profile/profile';
import { MButton, MIconButton } from '../incastro/ui';

function Choice<T extends string | boolean | null>({ label, value, options, onChange, id, hint }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void; id: string; hint?: ReactNode }) {
  return (
    <section className="set__sec">
      <div className="mlbl" id={id} style={{ margin: 0 }}>
        {label}
      </div>
      <div className="mtokens" role="radiogroup" aria-labelledby={id}>
        {options.map(([v, text]) => (
          <button key={String(v)} type="button" role="radio" aria-checked={value === v} className={`mtoken wide ${value === v ? 'on' : ''}`} data-testid={`${id}-${String(v)}`} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
      {hint && <p className="set__hint">{hint}</p>}
    </section>
  );
}

export function SettingsScreen() {
  const { back, settings, updateSettings } = useApp();
  const profile = useProfile();
  const [editing, setEditing] = useState(false);
  const reducedEffective = settings.reducedMotion ?? systemPrefersReducedMotion();
  return (
    <main className="mscreen" data-testid="settings">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(7,14,26,.6)' }} />
      <div className="mtop">
        <MIconButton icon="back" label="Indietro" onClick={back} data-testid="settings-back" />
        <span className="mpill">Opzioni</span>
        <span style={{ width: 40 }} aria-hidden />
      </div>
      <div className="mscroll" style={{ zIndex: 10 }}>
        <div className="mpanel mcol set" style={{ padding: '14px 12px' }}>
          <section className="set__me">
            <Face src={PLAYER_FACES[profile.face].src} size={64} />
            <div>
              <b>{profile.nick}</b>
              <small>Il tuo volto e il tuo soprannome</small>
            </div>
            <MButton small onClick={() => setEditing(true)} data-testid="settings-profile">
              Cambia
            </MButton>
          </section>

          <Choice<AnimationSpeed>
            id="speed"
            label="Velocità delle rotazioni"
            value={settings.animationSpeed}
            onChange={(v) => updateSettings({ animationSpeed: v })}
            options={[
              ['normal', 'Normale'],
              ['fast', 'Veloce'],
              ['instant', 'Istantanea'],
            ]}
          />
          <Choice<boolean | null>
            id="motion"
            label="Riduci animazioni"
            value={settings.reducedMotion}
            onChange={(v) => updateSettings({ reducedMotion: v })}
            options={[
              [null, 'Sistema'],
              [true, 'Sì'],
              [false, 'No'],
            ]}
            hint={`Ora: ${reducedEffective ? 'animazioni ridotte, senza fulmini né scosse' : 'animazioni complete'}.`}
          />
          <Choice<boolean>
            id="ruler"
            label="Aiuti sul totem"
            value={settings.showRuler}
            onChange={(v) => updateSettings({ showRuler: v })}
            options={[
              [true, 'Mostra'],
              [false, 'Nascondi'],
            ]}
            hint="I numeri accanto ai blocchi e i colori delle pietre (blu sotto, arancione sopra) dicono quanti scatti servono per allinearsi. Se li nascondi devi contare da solo."
          />
          <Choice<boolean>
            id="vibration"
            label="Vibrazione"
            value={settings.vibration}
            onChange={(v) => updateSettings({ vibration: v })}
            options={[
              [true, 'Sì'],
              [false, 'No'],
            ]}
            hint={canVibrate() ? 'Una breve vibrazione quando due teste si allineano e a fine partita.' : 'Questo dispositivo non supporta la vibrazione: l\'opzione vale sui telefoni che la hanno.'}
          />
          <InstallButton tone="gld" />
          <p className="set__ver">MAKOKA v{__APP_VERSION__} · versione {__BUILD_ID__} · funziona anche senza rete dopo il primo caricamento.</p>
        </div>
      </div>
      {editing && <ProfileModal onClose={() => setEditing(false)} />}
    </main>
  );
}
