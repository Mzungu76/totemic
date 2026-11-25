import { getAvailableViews, type ViewId } from '../domain';

/** Riga scorrevole compatta di preset di vista: cambia solo la proiezione grafica. */
export function ViewSelector({ value, onChange }: { value: ViewId | 'free'; onChange: (v: ViewId) => void }) {
  return (
    <div className="view-selector" role="tablist" aria-label="Vista del Totem">
      {getAvailableViews().map((v) => (
        <button
          key={v.id}
          type="button"
          role="tab"
          aria-selected={value === v.id}
          aria-label={v.label}
          className={`view-chip ${value === v.id ? 'view-chip--on' : ''}`}
          onClick={() => onChange(v.id)}
          data-testid={`view-${v.id}`}
        >
          <span className="view-chip__long">{v.label}</span>
          <span className="view-chip__short" aria-hidden>
            {v.shortLabel}
          </span>
        </button>
      ))}
    </div>
  );
}
