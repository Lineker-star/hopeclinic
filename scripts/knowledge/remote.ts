/**
 * Talks to the site's ingestion endpoints. Proof of identity, in this order:
 *  - GitHub Actions: a short-lived OIDC token (no stored secret at all);
 *  - elsewhere: CRON_SECRET, if one is set on the server too.
 */
export const SITE = (process.env.KNOWLEDGE_SITE ?? 'https://hopeclinic.koume.org').replace(/\/$/, '');

async function token(): Promise<string> {
  const url = process.env.ACTIONS_ID_TOKEN_REQUEST_URL; const req = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  if (url && req) {
    const res = await fetch(`${url}&audience=hopeclinic-knowledge`, { headers: { Authorization: `Bearer ${req}` } });
    if (!res.ok) throw new Error(`GitHub did not issue an identity token (${res.status})`);
    return (await res.json() as { value: string }).value;
  }
  if (process.env.CRON_SECRET) return process.env.CRON_SECRET;
  throw new Error('Run this from GitHub Actions (npm run knowledge:refresh there), or set CRON_SECRET.');
}

export async function post<T>(path: string, body?: Uint8Array): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${SITE}${path}`, {
      method: 'POST', body: body as BodyInit | undefined,
      headers: { Authorization: `Bearer ${await token()}`, ...(body ? { 'Content-Type': 'application/gzip' } : {}) },
      signal: AbortSignal.timeout(90_000),
    }).catch((e: unknown) => ({ ok: false, status: 599, text: async () => String(e) }) as Response);
    const text = await res.text();
    if (res.ok) return JSON.parse(text) as T;
    if (res.status < 500 || attempt >= 3) throw new Error(`${path} answered ${res.status}: ${text.slice(0, 300)}`);
    await new Promise(r => setTimeout(r, 5000 * 2 ** attempt));
  }
}
