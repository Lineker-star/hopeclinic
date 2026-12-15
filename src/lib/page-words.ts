/**
 * The words of a page written in code (booking form, tracker, app screens…), made editable in the live editor.
 * Each text of an English / French dictionary becomes a field of one section, labelled with its English text.
 * A function such as `(n) => \`${n} slots\`` is shown as “{1} slots”; it is replaced only when the admin changes it.
 * No `@/` imports: the unit tests load this file directly with Node.
 */
import type { Field, Obj, SectionDef } from './home-content.ts';

type Dict = Record<string, unknown>;
const TOKENS = ['{1}', '{2}', '{3}', '{4}'];

/** “{1} slots” for a function with parameters; null for one without (a greeting by hour, a plural rule…). */
export function template(fn: unknown): string | null {
  if (typeof fn !== 'function') return null;
  try {
    const out = (fn as (...a: string[]) => unknown)(...TOKENS);
    return typeof out === 'string' && out.includes('{1}') ? out : null;
  } catch { return null; }
}

/** Every editable text of a dictionary, as [path, text]. */
export function flatten(d: unknown, prefix = '', pick?: string[]): [string, string][] {
  const out: [string, string][] = [];
  const walk = (v: unknown, path: string) => {
    if (typeof v === 'string') out.push([path, v]);
    else if (typeof v === 'function') { const t = template(v); if (t) out.push([path, t]); }
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}.${i}`));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
  };
  if (d && typeof d === 'object') for (const [k, x] of Object.entries(d)) if (!pick || pick.includes(k)) walk(x, prefix ? `${prefix}.${k}` : k);
  return out;
}

const clip = (s: string, n = 70) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** A section holding the words of a dictionary. `pick`: only these top-level keys. `extra`: other fields first (a photo…). */
export function words(id: string, label: string, help: string, en: Dict, fr: Dict | null, opts: { pick?: string[]; extra?: Field[]; extraDefaults?: Obj } = {}): SectionDef {
  const list = flatten(en, '', opts.pick);
  const frMap = new Map(fr ? flatten(fr, '', opts.pick) : []);
  const fields: Field[] = list.map(([k, v]) => {
    const hint = v.includes('{1}') ? 'Keep {1}, {2}…: they are replaced by the real values.' : undefined;
    const max = Math.max(160, v.length * 3);
    return v.length > 90 ? { k, label: clip(v), type: 'area', max, hint } : { k, label: clip(v), type: 'text', max, hint };
  });
  const defaults: Obj = { ...opts.extraDefaults, ...Object.fromEntries(list) };
  const frDefaults = Object.fromEntries(list.filter(([k]) => frMap.has(k)).map(([k]) => [k, frMap.get(k)!]));
  if (Object.keys(frDefaults).length) defaults.fr = { ...(opts.extraDefaults?.fr ?? {}), ...frDefaults };
  return { id, label, help, fields: [...(opts.extra ?? []), ...fields], defaults };
}

/**
 * The dictionary with the admin's words. `get(path)` gives the saved text for the visitor's language, or nothing.
 * An emptied text keeps the built-in one, so a button never loses its label.
 */
export function applyWords<T>(base: T, get: (path: string) => string | undefined, prefix = ''): T {
  const walk = (v: unknown, path: string): unknown => {
    if (typeof v === 'string') { const s = get(path); return s && s.trim() ? s : v; }
    if (typeof v === 'function') {
      const t = template(v); const s = get(path);
      if (!t || !s || !s.trim() || s === t) return v;
      return (...a: unknown[]) => s.replace(/\{(\d)\}/g, (m, i) => (a[Number(i) - 1] === undefined ? m : String(a[Number(i) - 1])));
    }
    if (Array.isArray(v)) return v.map((x, i) => walk(x, `${path}.${i}`));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, path ? `${path}.${k}` : k)]));
    return v;
  };
  return walk(base, prefix) as T;
}
