/**
 * Viste disponibili. Il dominio conosce solo gli identificatori: la proiezione
 * grafica è nel renderer. Cambiare vista non modifica mai lo stato di gioco.
 */
export type ViewId = 'front' | 'back' | 'left' | 'right' | 'top' | 'iso';

export interface ViewInfo {
  id: ViewId;
  label: string;
  shortLabel: string;
}

const VIEWS: readonly ViewInfo[] = [
  { id: 'front', label: 'Fronte', shortLabel: 'Fronte' },
  { id: 'back', label: 'Retro', shortLabel: 'Retro' },
  { id: 'left', label: 'Sinistra', shortLabel: 'Sin.' },
  { id: 'right', label: 'Destra', shortLabel: 'Des.' },
  { id: 'top', label: 'Alto', shortLabel: 'Alto' },
  { id: 'iso', label: 'Assonometrica', shortLabel: 'Asson.' },
];

export function getAvailableViews(): readonly ViewInfo[] {
  return VIEWS;
}
