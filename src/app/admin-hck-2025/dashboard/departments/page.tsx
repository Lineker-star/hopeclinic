'use client';
import { shrinkImage } from '@/lib/upload-image';
import { BRAND } from '@/lib/brand';
import { useEffect, useState, useCallback } from 'react';
import { Plus, Edit3, Trash2, ToggleLeft, ToggleRight, X, Save, RefreshCw, CheckCircle, Upload, AlertCircle } from 'lucide-react';

interface Dept {
  id: string; slug: string; name: string; description: string;
  icon_name?: string; image_url?: string; color?: string;
  is_active: boolean; order_index: number;
  hod_name?: string; hod_title?: string; hod_bio?: string;
}

const inputCls = 'w-full border border-brand-blue-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600';

function Modal({ dept, onClose, onSave }: {
  dept: Partial<Dept>; onClose: () => void; onSave: (d: Partial<Dept>) => Promise<void>
}) {
  const [form, setForm]     = useState<Partial<Dept>>(dept);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (k: keyof Dept, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const uploadImg = async (file: File) => {
    setUploading(true);
    const fd = new FormData(); fd.append('file', await shrinkImage(file)); fd.append('folder', 'departments');
    try {
      const r = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      if (r.ok) { const { url } = await r.json() as { url: string }; if (url) set('image_url', url); }
    } catch { /* ignore */ }
    setUploading(false);
  };

  const submit = async () => { setSaving(true); await onSave(form); setSaving(false); };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-brand-blue-100 sticky top-0 bg-white z-10">
          <h2 className="font-bold text-brand-ink text-lg" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            {dept.id ? 'Edit Department' : 'Add Department'}
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-brand-blue-50 text-brand-body"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="block text-xs font-semibold text-brand-ink mb-1">Name *</label>
              <input value={form.name ?? ''} onChange={e => set('name', e.target.value)} className={inputCls} /></div>
            <div><label className="block text-xs font-semibold text-brand-ink mb-1">Slug *</label>
              <input value={form.slug ?? ''} onChange={e => set('slug', e.target.value)} className={inputCls} placeholder="emergency" /></div>
          </div>
          <div><label className="block text-xs font-semibold text-brand-ink mb-1">Description</label>
            <textarea value={form.description ?? ''} onChange={e => set('description', e.target.value)} rows={3} className={inputCls + ' resize-none'} /></div>

          {/* Image upload */}
          <div>
            <label className="block text-xs font-semibold text-brand-ink mb-1">Department Image</label>
            {form.image_url && <img src={form.image_url} alt="" className="w-full h-32 object-cover rounded-lg mb-2" />}
            <div className="flex gap-2">
              <input value={form.image_url ?? ''} onChange={e => set('image_url', e.target.value)}
                className={inputCls + ' flex-1'} placeholder="Image URL or upload below" />
              <label className="flex-shrink-0 flex items-center gap-1 bg-brand-blue-50 text-brand-ink px-3 py-2 rounded-lg text-sm cursor-pointer hover:bg-brand-blue-100">
                {uploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && uploadImg(e.target.files[0])} />
              </label>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="block text-xs font-semibold text-brand-ink mb-1">Accent Color</label>
              <input type="color" value={form.color ?? BRAND.blue600} onChange={e => set('color', e.target.value)} className="w-full h-10 border border-brand-blue-100 rounded-lg cursor-pointer px-1" /></div>
            <div><label className="block text-xs font-semibold text-brand-ink mb-1">Order</label>
              <input type="number" value={form.order_index ?? 0} onChange={e => set('order_index', +e.target.value)} className={inputCls} /></div>
          </div>

          <div className="bg-surface-soft rounded-xl p-4 border border-brand-blue-100">
            <p className="text-xs font-semibold text-brand-ink uppercase tracking-wide mb-3">Head of Department (HOD)</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <div><label className="block text-xs text-brand-muted mb-1">Name</label>
                <input value={form.hod_name ?? ''} onChange={e => set('hod_name', e.target.value)} className={inputCls} /></div>
              <div><label className="block text-xs text-brand-muted mb-1">Title</label>
                <input value={form.hod_title ?? ''} onChange={e => set('hod_title', e.target.value)} className={inputCls} /></div>
            </div>
            <div className="mt-3"><label className="block text-xs text-brand-muted mb-1">Bio</label>
              <textarea value={form.hod_bio ?? ''} onChange={e => set('hod_bio', e.target.value)} rows={2} className={inputCls + ' resize-none'} /></div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_active ?? true} onChange={e => set('is_active', e.target.checked)} className="w-4 h-4 accent-brand-blue-600" />
            <span className="text-sm text-brand-body">Active / Visible on site</span>
          </label>
        </div>
        <div className="flex gap-3 px-6 py-4 border-t border-brand-blue-100">
          <button onClick={onClose} className="flex-1 border border-brand-blue-100 text-brand-body py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-blue-50">Cancel</button>
          <button onClick={submit} disabled={saving || !form.name || !form.slug}
            className="flex-1 flex items-center justify-center gap-2 bg-brand-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-blue-700 disabled:opacity-60">
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving…' : 'Save & Publish'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DepartmentsManager() {
  const [depts, setDepts]   = useState<Dept[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]   = useState<Partial<Dept> | null>(null);
  const [toast, setToast]   = useState<{ msg: string; ok: boolean } | null>(null);

  const showToast = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3000); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/admin/departments');
      if (r.ok) { setDepts(await r.json() as Dept[]); }
      else setDepts([]);
    } catch { setDepts([]); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggle = async (id: string) => {
    const item = depts.find(d => d.id === id);
    if (!item) return;
    const r = await fetch(`/api/admin/departments/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !item.is_active }),
    }).catch(() => null);
    if (r?.ok) await load();
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this department?')) return;
    const r = await fetch(`/api/admin/departments/${id}`, { method: 'DELETE' }).catch(() => null);
    if (r?.ok) { showToast('Deleted'); await load(); }
    else showToast('Delete failed', false);
  };

  const save = async (form: Partial<Dept>) => {
    try {
      const r = await fetch(form.id ? `/api/admin/departments/${form.id}` : '/api/admin/departments', {
        method: form.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({})) as { error?: string };
        showToast('Save failed: ' + (err.error ?? `HTTP ${r.status}`), false);
        return;
      }
      showToast('Saved — frontend updated!');
      setModal(null);
      await load();
    } catch { showToast('Network error — please try again', false); }
  };

  return (
    <div>
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold ${toast.ok ? 'bg-green-700 text-white' : 'bg-red-600 text-white'}`}>
          {toast.ok ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />} {toast.msg}
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink" style={{ fontFamily: 'Cormorant Garamond, serif' }}>Departments Manager</h1>
          <p className="text-brand-muted text-sm">{depts.filter(d => d.is_active).length} active · {depts.length} total</p>
        </div>
        <button onClick={() => setModal({ is_active: true, order_index: depts.length })}
          className="flex items-center gap-2 bg-brand-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-blue-700 transition-colors">
          <Plus className="w-4 h-4" /> Add Department
        </button>
      </div>

      <div className="bg-white rounded-xl border border-brand-blue-100 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-brand-muted"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-40" /><p className="text-sm">Loading from Supabase…</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead className="bg-surface-soft border-b border-brand-blue-100">
                <tr>{['#', 'Department', 'Slug', 'HOD', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-brand-body uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-brand-blue-100">
                {depts.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-14 text-center text-brand-muted text-sm">No departments yet. Click &ldquo;Add Department&rdquo; to create one.</td></tr>
                )}
                {depts.sort((a, b) => a.order_index - b.order_index).map(d => (
                  <tr key={d.id} className="hover:bg-surface-soft transition-colors">
                    <td className="px-4 py-3 text-brand-muted text-xs">{d.order_index}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {d.color && <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />}
                        <span className="font-semibold text-brand-ink">{d.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-brand-muted">{d.slug}</td>
                    <td className="px-4 py-3 text-xs text-brand-body">{d.hod_name ?? <span className="text-brand-muted">—</span>}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${d.is_active ? 'bg-green-100 text-green-800' : 'bg-brand-blue-50 text-brand-muted'}`}>
                        {d.is_active ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => setModal(d)} className="p-1.5 rounded-lg text-brand-ink hover:bg-brand-blue-50"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => toggle(d.id)} className={`p-1.5 rounded-lg ${d.is_active ? 'text-green-600 hover:bg-green-50' : 'text-brand-muted hover:bg-brand-blue-50'}`}>
                          {d.is_active ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                        </button>
                        <button onClick={() => remove(d.id)} className="p-1.5 rounded-lg text-brand-red-500 hover:bg-red-50"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {modal && <Modal dept={modal} onClose={() => setModal(null)} onSave={save} />}
    </div>
  );
}
