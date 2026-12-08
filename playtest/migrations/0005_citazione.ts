import type { Migration } from './index';

/**
 * Citazione dei tester: chi vuole, se il gioco sarà pubblicato, compare per nome o nickname nella pagina dei playtester (dopo un numero minimo
 * di partite completate). `credit_mode`: no | name | nick; `credit_text`: come vuole essere citato; `credit_at`: quando ha scelto.
 * È un consenso a parte, revocabile: i tester già iscritti restano su «no».
 */
export const m0005: Migration = {
  id: '0005_citazione',
  statements: [
    `ALTER TABLE testers ADD COLUMN credit_mode TEXT NOT NULL DEFAULT 'no'`,
    `ALTER TABLE testers ADD COLUMN credit_text TEXT`,
    `ALTER TABLE testers ADD COLUMN credit_at INTEGER`,
  ],
};
