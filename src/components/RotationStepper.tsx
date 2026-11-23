import { MAX_STEPS_PER_MOVE, MIN_STEPS_PER_MOVE } from '../domain';
import { Icon } from './Icon';

/** Selettore degli scatti (1-30) con equivalente angolare sempre visibile. */
export function RotationStepper({ value, onChange, disabled, max = MAX_STEPS_PER_MOVE }: { value: number; onChange: (v: number) => void; disabled?: boolean; max?: number }) {
  const set = (v: number) => onChange(Math.max(MIN_STEPS_PER_MOVE, Math.min(max, v)));
  return (
    <div className="stepper" role="group" aria-label="Numero di scatti">
      <button type="button" className="stepper__btn" aria-label="Uno scatto in meno" onClick={() => set(value - 1)} disabled={disabled || value <= MIN_STEPS_PER_MOVE}>
        <Icon name="minus" size={26} />
      </button>
      <div className="stepper__value" aria-live="polite">
        <span className="stepper__num" data-testid="steps-value">
          {value}
        </span>
        <span className="stepper__unit">{value === 1 ? 'scatto' : 'scatti'}</span>
        <span className="stepper__deg">= {value * 60}°</span>
      </div>
      <button type="button" className="stepper__btn" aria-label="Uno scatto in più" onClick={() => set(value + 1)} disabled={disabled || value >= max}>
        <Icon name="plus" size={26} />
      </button>
    </div>
  );
}
