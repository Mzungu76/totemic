/**
 * Regola della torta: uno PREPARA il totem (sceglie come girare ogni testa), l'altro SCEGLIE se iniziare o lasciare iniziare
 * l'avversario. Chi prepara ha tutto l'interesse a un totem equilibrato, perché dall'altra parte si sceglie il lato migliore.
 * Qui ci sono le due schermate; la scelta del bot e l'avvio della partita stanno in IncastroScreen (locale) e nel server (online).
 */
import { useMemo, useState } from 'react';
import { totemFor } from '../../domain/model/constants';
import { makeBlockDefinition } from '../../domain/model/blocks';
import { locksFromOrientations } from '../../domain/rules/kernel';
import { isValidStart, randomStart } from '../../domain/interlock/model';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import { Face } from '../profile/profile';
import { TurnStage } from './TurnStage';
import { useTweenedAngles } from './motion';
import { MButton, MIcon, MIconButton } from './ui';

const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, k) => lo + k);

function useTotem(o: readonly number[], reduced: boolean, stepMs: number) {
  const n = o.length;
  const order = useMemo(() => totemFor(n), [n]);
  const base0 = useMemo(() => range(0, n - 1), [n]);
  const angles = useTweenedAngles(base0, o as number[], reduced ? 0 : stepMs);
  const blocks: RenderBlock[] = useMemo(() => order.map((id, i) => ({ def: makeBlockDefinition(id), angle: angles[i], stackIndex: i })), [angles, order]);
  return blocks;
}

/** Perché un totem non è valido, o null se lo è. */
export function startProblem(o: readonly number[]): string | null {
  if (isValidStart(o)) return null;
  return o[0] === 0 ? 'La base non può guardare il Fuoco' : 'Troppe teste già allineate';
}

interface PrepProps {
  initial: readonly number[];
  reduced: boolean;
  stepMs: number;
  /** Chi sceglierà l'inizio, per dirlo a chi prepara. */
  chooserName: string;
  chooserFace: string;
  onReady: (o: number[]) => void;
  onBack: () => void;
}

export function PrepStage({ initial, reduced, stepMs, chooserName, chooserFace, onReady, onBack }: PrepProps) {
  const [o, setO] = useState<number[]>([...initial]);
  const blocks = useTotem(o, reduced, stepMs);
  const problem = startProblem(o);
  return (
    <main className="mscreen" data-testid="pie-prep">
      <TurnStage
        reduced={reduced}
        blocks={blocks}
        interactive
        onSelect={(pos) => setO((cur) => cur.map((x, i) => (i === pos ? (x + 1) % 6 : x)))}
        locked={locksFromOrientations(o)}
        insetTop={120}
        insetBottom={190}
      />
      <div className="mtop">
        <MIconButton icon="back" label="Indietro" onClick={onBack} data-testid="pie-back" />
        <span className="mpill">Prepara il totem</span>
        <span style={{ width: 40 }} aria-hidden />
      </div>
      <div className="prep" data-testid="pie-panel">
        <p className="prep__who">
          <Face src={chooserFace} size={30} />
          <span>
            <b>{chooserName}</b> sceglierà chi inizia: fai un totem equilibrato
          </span>
        </p>
        <p className={`prep__state${problem ? ' bad' : ''}`} data-testid="pie-state" role="status">
          {problem ?? 'Tocca le teste per girarle'}
        </p>
        <div className="prep__btns">
          <button type="button" className="sigil__b" aria-label="Totem a caso" data-testid="pie-random" onClick={() => setO(randomStart((Math.random() * 2 ** 32) >>> 0, o.length))}>
            <MIcon name="rot" size={24} />
          </button>
          <MButton tone="pri" onClick={() => onReady(o)} disabled={!!problem} data-testid="pie-ready" style={{ flex: 1 }}>
            Pronto
          </MButton>
        </div>
      </div>
    </main>
  );
}

interface ChooseProps {
  o: readonly number[];
  reduced: boolean;
  stepMs: number;
  preparerName: string;
  preparerFace: string;
  /** Chi sceglie: se è un bot si mostra solo l'attesa. */
  chooserName: string;
  waiting?: boolean;
  /** Testo dell'attesa, se diverso da «… sta scegliendo». */
  waitingText?: string;
  onChoose?: (first: boolean) => void;
}

export function ChooseStage({ o, reduced, stepMs, preparerName, preparerFace, chooserName, waiting = false, waitingText, onChoose }: ChooseProps) {
  const blocks = useTotem(o, reduced, 0);
  void stepMs;
  return (
    <main className="mscreen" data-testid="pie-choose" data-waiting={waiting ? 'true' : 'false'}>
      <TurnStage reduced={reduced} blocks={blocks} locked={locksFromOrientations(o)} insetTop={120} insetBottom={190} />
      <div className="mtop">
        <span style={{ width: 40 }} aria-hidden />
        <span className="mpill">{waiting ? 'Si sceglie chi inizia' : 'Chi inizia?'}</span>
        <span style={{ width: 40 }} aria-hidden />
      </div>
      <div className="prep">
        {!waitingText && (
          <p className="prep__who">
            <Face src={preparerFace} size={30} />
            <span>
              <b>{preparerName}</b> ha preparato il totem
            </span>
          </p>
        )}
        {waiting ? (
          <p className="prep__state" role="status" data-testid="pie-waiting">
            {waitingText ?? `${chooserName} sta scegliendo…`}
          </p>
        ) : (
          <div className="prep__choose">
            <MButton tone="gld" onClick={() => onChoose?.(true)} data-testid="pie-first">
              Inizio io
            </MButton>
            <MButton onClick={() => onChoose?.(false)} data-testid="pie-second">
              Inizia {preparerName}
            </MButton>
            <small>Chi inizia gira un solo scatto.</small>
          </div>
        )}
      </div>
    </main>
  );
}
