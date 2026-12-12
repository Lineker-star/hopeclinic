'use client';
import { useCallback, useEffect, useState } from 'react';
import { Plus, Shield, Trash2, X, KeyRound, Loader2 } from 'lucide-react';
import { Field, SaveButton, inputCls } from '@/components/admin/ui';
import { useAdmin } from '@/components/admin/AdminContext';
import { formatDate } from '@/lib/utils';

interface AdminRow { id: string; email: string; name: string; role: 'admin' | 'super_admin'; is_active: boolean; last_login?: string | null; created_at: string; totp_enabled?: boolean | null }

export default function AdminsManager() {
  const me = useAdmin();
  const [rows, setRows] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState<{ name: string; email: string; password: string; role: 'admin' | 'super_admin' } | null>(null);
  const [pwFor, setPwFor] = useState<AdminRow | null>(null);
  const [newPw, setNewPw] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');

  const load = useCallback(() => {
    setLoading(true); setError('');
    fetch('/api/admin/admins')
      .then(async r => { const d = await r.json().catch(() => []); if (!r.ok) throw new Error(r.status === 503 ? 'Database not available.' : d.error || 'Could not load admins'); return d; })
      .then(d => setRows(Array.isArray(d) ? d : []))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const call = async (url: string, method: string, body?: unknown) => {
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || 'Request failed');
    return d;
  };

  const create = async () => {
    if (!form) return;
    setSaving(true); setError('');
    try { await call('/api/admin/admins', 'POST', form); setForm(null); load(); }
    catch (e) { setError((e as Error).message); }
    finally { setSaving(false); }
  };

  const update = async (a: AdminRow, patch: Record<string, unknown>) => {
    setBusyId(a.id); setError('');
    try { await call(`/api/admin/admins/${a.id}`, 'PUT', patch); load(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusyId(''); }
  };

  const remove = async (a: AdminRow) => {
    if (!confirm(`Delete admin ${a.email}? They will lose access immediately. This cannot be undone.`)) return;
    setBusyId(a.id);
    try { await call(`/api/admin/admins/${a.id}`, 'DELETE'); load(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusyId(''); }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink flex items-center gap-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}><Shield className="w-6 h-6" /> Admin Users</h1>
          <p className="text-sm text-brand-muted">Who can sign in to this CMS. Passwords are stored hashed (bcrypt).</p>
        </div>
        <button onClick={() => { setForm({ name: '', email: '', password: '', role: 'admin' }); setError(''); }}
          className="inline-flex items-center gap-2 bg-brand-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-brand-blue-700">
          <Plus className="w-4 h-4" /> Add admin
        </button>
      </div>

      {error && <p role="alert" className="text-sm text-brand-red-500 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</p>}

      <div className="bg-white rounded-xl border border-brand-blue-100 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-surface-soft text-left text-xs text-brand-muted uppercase">
            <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Last login</th><th className="px-4 py-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-brand-blue-100">
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-brand-muted">Loading…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-brand-muted">No admin accounts in the database. You are signed in with the bootstrap account from the environment variables — add a real account here.</td></tr>
            ) : rows.map(a => {
              const self = a.id === me?.adminId;
              return (
                <tr key={a.id}>
                  <td className="px-4 py-3"><p className="font-semibold text-brand-ink">{a.name}{self && <span className="ml-1 text-xs text-brand-muted">(you)</span>}</p><p className="text-xs text-brand-muted">{a.email}</p>{a.totp_enabled ? <span className="inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">Two-step ON</span> : <span className="inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">Two-step off</span>}</td>
                  <td className="px-4 py-3">
                    <select value={a.role} disabled={self || busyId === a.id} onChange={e => update(a, { role: e.target.value })} className="border border-brand-blue-100 rounded-md px-2 py-1 text-xs">
                      <option value="admin">Admin</option><option value="super_admin">Super admin</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button disabled={self || busyId === a.id} onClick={() => update(a, { is_active: !a.is_active })}
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${a.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'} disabled:cursor-default`}>
                      {a.is_active ? 'Active' : 'Disabled'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-xs text-brand-muted">{a.last_login ? formatDate(a.last_login) : 'Never'}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {busyId === a.id && <Loader2 className="inline w-4 h-4 animate-spin text-brand-muted mr-2" />}
                    <button onClick={() => { setPwFor(a); setNewPw(''); }} className="p-1.5 text-brand-muted hover:text-brand-ink" title="Reset password"><KeyRound className="w-4 h-4" /></button>
                    {a.totp_enabled && !self && <button onClick={async () => { if (!confirm('Turn off two-step sign-in for ' + a.email + '? Use this only if they lost their phone.')) return; await fetch('/api/admin/auth/2fa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reset', adminId: a.id }) }); setRows(rs => rs.map(r => r.id === a.id ? { ...r, totp_enabled: false } : r)); }} className="p-1.5 text-xs text-brand-muted hover:text-brand-red-500" title="Reset two-step sign-in">Reset 2FA</button>}
                    {!self && <button onClick={() => remove(a)} className="p-1.5 text-brand-muted hover:text-brand-red-500" title="Delete"><Trash2 className="w-4 h-4" /></button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between"><h2 className="font-bold text-lg text-brand-ink">New admin</h2><button onClick={() => setForm(null)} aria-label="Close"><X className="w-5 h-5" /></button></div>
            <Field label="Full name"><input className={inputCls} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Email"><input type="email" className={inputCls} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Temporary password" hint="At least 10 characters. Share it privately; ask them to change it.">
              <input type="password" autoComplete="new-password" className={inputCls} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            </Field>
            <Field label="Role">
              <select className={inputCls} value={form.role} onChange={e => setForm({ ...form, role: e.target.value as 'admin' | 'super_admin' })}>
                <option value="admin">Admin — manages content</option><option value="super_admin">Super admin — also manages admins</option>
              </select>
            </Field>
            {error && <p className="text-sm text-brand-red-500">{error}</p>}
            <div className="flex justify-end gap-2"><button onClick={() => setForm(null)} className="px-4 py-2 rounded-lg border border-brand-blue-100 text-sm">Cancel</button><SaveButton saving={saving} onClick={create} label="Create" /></div>
          </div>
        </div>
      )}

      {pwFor && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between"><h2 className="font-bold text-lg text-brand-ink">Reset password — {pwFor.name}</h2><button onClick={() => setPwFor(null)} aria-label="Close"><X className="w-5 h-5" /></button></div>
            <Field label="New password" hint="At least 10 characters.">
              <input type="password" autoComplete="new-password" className={inputCls} value={newPw} onChange={e => setNewPw(e.target.value)} />
            </Field>
            <div className="flex justify-end gap-2">
              <button onClick={() => setPwFor(null)} className="px-4 py-2 rounded-lg border border-brand-blue-100 text-sm">Cancel</button>
              <SaveButton saving={busyId === pwFor.id} onClick={async () => { await update(pwFor, { password: newPw }); setPwFor(null); }} label="Update password" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
