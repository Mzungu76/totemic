/** «Prova con una partita guidata»: la richiesta passa dalla home alla schermata di gioco per una sola volta. */
const KEY = 'makoka.tutorial';

export function requestTutorial(): void {
  try {
    window.sessionStorage.setItem(KEY, '1');
  } catch {
    /* senza archiviazione la partita guidata parte comunque dalla schermata di creazione */
  }
}

export function peekTutorialRequest(): boolean {
  try {
    return window.sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function clearTutorialRequest(): void {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* niente da fare */
  }
}
