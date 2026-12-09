/** Tutte le schermate di «Come si gioca»: quelle statiche (`tutorialScreens`) e quelle interattive (`tutorialLive`). */
import type { ReactNode } from 'react';
import { LIVE } from './tutorialLive';
import { SCREEN_IDS, type ScreenId } from './tutorialOrder';
import { STATIC } from './tutorialScreens';

export { SCREEN_IDS };
export type { ScreenId };
export const SCREENS: Record<ScreenId, () => ReactNode> = { ...STATIC, ...LIVE } as Record<ScreenId, () => ReactNode>;
