/**
 * La prima apertura porta ai livelli prima che la pagina sia caricata del tutto: il browser sostituisce la voce di cronologia invece di
 * aggiungerla, e «indietro» uscirebbe dall'app. In quel caso il pulsante indietro dei livelli va alla home da solo.
 */
let fromIntro = false;
export const markIntro = (): void => {
  fromIntro = true;
};
export const takeIntro = (): boolean => {
  const v = fromIntro;
  fromIntro = false;
  return v;
};
