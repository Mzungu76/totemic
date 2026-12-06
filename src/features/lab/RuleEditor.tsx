/** Scheda di una versione di regolamento del laboratorio: nome, note e le regole che si possono combinare. */
import { useState } from 'react';
import { Segmented, Sheet } from '../../components/night';
import type { LabRules, MagicStack, ShiftDir } from '../../lab/engine';

export function RuleEditor({ initial, onSave, onClose }: { initial: LabRules; onSave: (r: LabRules) => void; onClose: () => void }) {
  const [r, setR] = useState<LabRules>({ ...initial, builtin: false, kind: 'lab' });
  const set = (p: Partial<LabRules>) => setR((x) => ({ ...x, ...p }));
  return (
    <Sheet title="Versione del regolamento" onClose={onClose} testid="lab-editor">
      <form
        className="lab-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (r.name.trim()) onSave({ ...r, name: r.name.trim() });
        }}
      >
        <label className="lab-field">
          <span>Nome</span>
          <input value={r.name} maxLength={40} onChange={(e) => set({ name: e.target.value })} data-testid="lab-name" />
        </label>
        <label className="lab-field">
          <span>Note</span>
          <textarea value={r.note ?? ''} maxLength={300} rows={2} onChange={(e) => set({ note: e.target.value })} />
        </label>
        <div className="lab-field">
          <span>Apertura (teste singole finché tutte hanno lasciato il Fuoco)</span>
          <Segmented id="lab-opening" label="Apertura" value={r.opening} options={[[true, 'Sì'], [false, 'No: totem a caso']]} onChange={(v) => set({ opening: v })} />
        </div>
        <div className="lab-field">
          <span>Sposta una testa non allineata (dopo l'apertura, al posto di girare)</span>
          <Segmented<ShiftDir>
            id="lab-shift"
            label="Spostamento"
            value={r.shift}
            options={[
              ['none', 'No'],
              ['up', 'In su'],
              ['down', 'In giù'],
              ['any', 'Ovunque'],
            ]}
            onChange={(v) => set({ shift: v })}
          />
        </div>
        {r.shift !== 'none' && (
          <>
            <div className="lab-field">
              <span>Può infilarsi tra due teste allineate (e staccarle)?</span>
              <Segmented id="lab-breaks" label="Rompe allineamenti" value={r.shiftBreaks} options={[[true, 'Sì'], [false, 'No']]} onChange={(v) => set({ shiftBreaks: v })} />
            </div>
            <div className="lab-field">
              <span>La testa spostata dorme per la mossa dell'avversario (come il Sonno)?</span>
              <Segmented id="lab-sleep" label="Dorme dopo lo spostamento" value={!!r.shiftSleep} options={[[true, 'Sì'], [false, 'No']]} onChange={(v) => set({ shiftSleep: v })} />
            </div>
            <div className="lab-field">
              <span>Chi si sposta? Con «solo gli uccelli» aquila e gufo non finiscono mai uno al posto dell'altro.</span>
              <Segmented
                id="lab-who"
                label="Chi si sposta"
                value={r.shiftWho ?? 'all'}
                options={[
                  ['all', 'Tutte le teste'],
                  ['birds', 'Solo aquila e gufo'],
                ]}
                onChange={(v) => set({ shiftWho: v })}
              />
            </div>
            <div className="lab-field">
              <span>Si sposta solo dove si incastra (si allinea con la testa sotto, sopra o con il Fuoco)?</span>
              <Segmented id="lab-align" label="Solo per incastrarsi" value={!!r.shiftAlign} options={[[false, 'No'], [true, 'Sì']]} onChange={(v) => set({ shiftAlign: v })} />
            </div>
            <div className="lab-field">
              <span>La testa appena spostata non cambia altezza (né spostandola né spostando un'altra testa che la farebbe scivolare): quando?</span>
              <Segmented
                id="lab-rest"
                label="Testa appena spostata"
                value={r.shiftRest ?? 'none'}
                options={[
                  ['none', 'Nessun freno'],
                  ['next', 'Nella mossa dopo'],
                  ['mine', 'Al turno dopo di chi l’ha spostata'],
                  ['both', 'Per un giro'],
                ]}
                onChange={(v) => set({ shiftRest: v })}
              />
            </div>
            <div className="lab-field">
              <span>Aquila</span>
              <Segmented
                id="lab-eagle"
                label="Aquila"
                value={r.eagle ?? 'free'}
                options={[
                  ['free', 'Come le altre'],
                  ['top', 'In cima per chiudere'],
                  ['fixed', 'Non si sposta'],
                ]}
                onChange={(v) => set({ eagle: v })}
              />
            </div>
            <div className="lab-field">
              <span>Spostamenti a testa per Luna</span>
              <Segmented
                id="lab-limit"
                label="Limite"
                value={String(r.shiftLimit)}
                options={[
                  ['0', 'Senza limite'],
                  ['1', '1'],
                  ['2', '2'],
                  ['3', '3'],
                  ['5', '5'],
                ]}
                onChange={(v) => set({ shiftLimit: Number(v) })}
              />
            </div>
          </>
        )}
        <div className="lab-field">
          <span>Apertura: scatti massimi per lasciare il Fuoco</span>
          <Segmented id="lab-openmax" label="Apertura" value={String(r.openMax ?? 5)} options={['5', '4', '3', '2'].map((v) => [v, v] as [string, string])} onChange={(v) => set({ openMax: Number(v) })} />
        </div>
        <div className="lab-field">
          <span>Rotazione: scatti massimi</span>
          <Segmented id="lab-maxsteps" label="Scatti massimi" value={String(r.maxSteps ?? 5)} options={['5', '3', '2', '1'].map((v) => [v, v] as [string, string])} onChange={(v) => set({ maxSteps: Number(v) })} />
        </div>
        <div className="lab-field">
          <span>Il gruppo gira solo fino al primo allineamento (né più né meno)?</span>
          <Segmented id="lab-exact" label="Solo fino all'allineamento" value={!!r.turnExact} options={[[false, 'No'], [true, 'Sì']]} onChange={(v) => set({ turnExact: v })} />
        </div>
        <div className="lab-field">
          <span>Si gira anche in senso antiorario?</span>
          <Segmented id="lab-both" label="Due sensi" value={!!r.bothWays} options={[[false, 'No'], [true, 'Sì']]} onChange={(v) => set({ bothWays: v })} />
        </div>
        <div className="lab-field">
          <span>Il Fuoco per ultimo: la base si allinea al Fuoco solo per completare il totem (o se non c'è altra mossa)?</span>
          <Segmented id="lab-firelast" label="Fuoco per ultimo" value={!!r.fireLast} options={[[false, 'No'], [true, 'Sì']]} onChange={(v) => set({ fireLast: v })} />
        </div>
        <div className="lab-field">
          <span>Chi completa il totem…</span>
          <Segmented id="lab-misere" label="Chi completa" value={!!r.misere} options={[[false, 'Vince'], [true, 'Perde']]} onChange={(v) => set({ misere: v })} />
        </div>
        <div className="lab-field">
          <span>Magie a testa per Luna (Sonno o Rabbia a scelta, dopo l'apertura, al posto di una mossa)</span>
          <Segmented
            id="lab-magic"
            label="Magie"
            value={String(r.magic ?? 0)}
            options={[
              ['0', 'No'],
              ['1', '1'],
              ['2', '2'],
              ['3', '3'],
            ]}
            onChange={(v) => set({ magic: Number(v) })}
          />
        </div>
        {(r.magic ?? 0) > 0 && (
          <div className="lab-field">
            <span>Quali Magie</span>
            <Segmented
              id="lab-types"
              label="Quali Magie"
              value={r.magicTypes ?? 'both'}
              options={[
                ['both', 'Sonno e Rabbia'],
                ['sleep', 'Solo Sonno'],
                ['rage', 'Solo Rabbia'],
              ]}
              onChange={(v) => set({ magicTypes: v })}
            />
          </div>
        )}
        {(r.magic ?? 0) > 0 && (
          <div className="lab-field">
            <span>Una Magia per turno: si può giocare anche mentre ne agiscono altre?</span>
            <Segmented<MagicStack>
              id="lab-stack"
              label="Magie insieme"
              value={r.magicStack ?? 'one'}
              options={[
                ['one', 'Una alla volta (app)'],
                ['reply', 'Anche con Magie attive'],
              ]}
              onChange={(v) => set({ magicStack: v })}
            />
          </div>
        )}
        <button type="submit" className="n-cta n-cta--gold" data-testid="lab-save">
          Salva
        </button>
      </form>
    </Sheet>
  );
}
