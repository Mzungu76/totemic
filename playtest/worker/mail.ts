/** Invio email con Resend. Attivo solo con RESEND_API_KEY e MAIL_FROM (mittente verificato): senza dominio non serve a nulla. */
import type { Deps, PtEnv } from './env';

export const mailEnabled = (env: PtEnv): boolean => !!(env.RESEND_API_KEY && env.MAIL_FROM);

export async function sendMail(env: PtEnv, deps: Deps, mail: { to: string; subject: string; text: string }): Promise<boolean> {
  if (!mailEnabled(env)) return false;
  try {
    const res = await deps.fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [mail.to], subject: mail.subject, text: mail.text }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
