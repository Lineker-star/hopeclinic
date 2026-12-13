'use client';
import { shrinkImage } from '@/lib/upload-image';
import { useEffect, useState, useCallback } from 'react';
import Image from '@/components/ui/SafeImage';
import {
  Plus, Edit3, Trash2, X, Save, RefreshCw,
  CheckCircle, Upload, AlertCircle,
} from 'lucide-react';
import type { StaffCategory } from '@/types';

interface StaffMember {
  id: string; name: string; title: string; category: StaffCategory;
  department?: string; image_url?: string; bio?: string;
  email?: string; phone?: string;
  is_active: boolean; order_index: number;
}

const TABS: { key: StaffCategory; label: string; emoji: string }[] = [
  { key: 'TOP_ADMINISTRATION', label: 'Administration',   emoji: '👑' },
  { key: 'RESIDENT_DOCTORS',   label: 'Resident Doctors', emoji: '⚕️' },
  { key: 'MAIN_NURSES',        label: 'Main Nurses',      emoji: '🩺' },
  { key: 'MIDWIVES',           label: 'Midwives',         emoji: '🤱' },
  { key: 'AIDING_NURSES',      label: 'Aiding Nurses',    emoji: '💉' },
  { key: 'SUPPORT_STAFF',      label: 'Support Staff',    emoji: '🏥' },
];

const inputCls = 'w-full border border-brand-blue-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600';

function Modal({ member, activeTab, onClose, onSave }: {
  member: Partial<StaffMember>; activeTab: StaffCategory;
  onClose: () => void; onSave: (m: Partial<StaffMember>) => Promise<void>;
}) {
  const [form, setForm]         = useState<Partial<StaffMember>>({ category: activeTab, is_active: true, ...member });
  const [saving, setSaving]     = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (k: keyof StaffMember, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const uploadPhoto = async (file: File) => {
    setUploading(true);
    const fd = new FormData(); fd.append('file', await shrinkImage(file)); fd.append('folder', 'staff');
    try {
      const r = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      if (r.ok) { const { url } = await r.json() as { url: string }; if (url) set('image_url', url); }
    } catch { /* ignore */ }
    setUploading(false);
  };

  const submit = async () => { setSaving(true); await onSave(form); setSaving(false); };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-brand-blue-100 sticky top-0 bg-white z-10">
          <h2 className="font-bold text-brand-ink text-lg" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            {member.id ? 'Edit Staff Member' : 'Add Staff Member'}
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-brand-blue-50 text-brand-body"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-6 space-y-4">
          {/* Photo */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-brand-blue-50 flex-shrink-0">
              {form.image_url
                ? <img src={form.image_url} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-2xl text-brand-blue-100">👤</div>}
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-brand-ink mb-1">Photo</label>
              <div className="flex gap-2">
                <input value={form.image_url ?? ''} onChange={e => set('image_url', e.target.value)}
                  className={inputCls + ' flex-1'} placeholder="Photo URL" />
                <label className="flex-shrink-0 flex items-center gap-1 bg-brand-blue-50 text-brand-ink px-3 py-2 rounded-lg text-sm cursor-pointer hover:bg-brand-blue-100">
                  {uploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && uploadPhoto(e.target.files[0])} />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-ink mb-1">Full Name *</label>
            <input value={form.name ?? ''} onChange={e => set('name', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-brand-ink mb-1">Title / Position *</label>
            <input value={form.title ?? ''} onChange={e => set('title', e.target.value)} className={inputCls} placeholder="e.g. Senior Nurse, Head of Department" />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-brand-ink mb-1">Category</label>
              <select value={form.category ?? activeTab} onChange={e => set('category', e.target.value as StaffCategory)} className={inputCls + ' bg-white'}>
                {TABS.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-ink mb-1">Department</label>
              <input value={form.department ?? ''} onChange={e => set('department', e.target.value)} className={inputCls} placeholder="e.g. Pediatrics" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-brand-ink mb-1">Email</label>
              <input type="email" value={form.email ?? ''} onChange={e => set('email', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-ink mb-1">Phone</label>
              <input type="tel" value={form.phone ?? ''} onChange={e => set('phone', e.target.value)} className={inputCls} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-ink mb-1">Bio (optional)</label>
            <textarea value={form.bio ?? ''} onChange={e => set('bio', e.target.value)} rows={3} className={inputCls + ' resize-none'} />
          </div>

          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-brand-ink mb-1">Order</label>
              <input type="number" value={form.order_index ?? 0} onChange={e => set('order_index', +e.target.value)} className={inputCls} />
            </div>
            <label className="flex items-center gap-2 cursor-pointer mt-4">
              <input type="checkbox" checked={form.is_active ?? true} onChange={e => set('is_active', e.target.checked)} className="w-4 h-4 accent-brand-blue-600" />
              <span className="text-sm text-brand-body">Active / Visible</span>
            </label>
          </div>
        </div>
        <div className="flex gap-3 px-6 py-4 border-t border-brand-blue-100">
          <button onClick={onClose} className="flex-1 border border-brand-blue-100 text-brand-body py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-blue-50">Cancel</button>
          <button onClick={submit} disabled={saving || !form.name || !form.title}
            className="flex-1 flex items-center justify-center gap-2 bg-brand-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-blue-700 disabled:opacity-60">
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving…' : 'Save & Publish'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StaffManager() {
  const [all, setAll]             = useState<StaffMember[]>([]);
  const [loading, setLoading]     = useState(true);
  const [activeTab, setActiveTab] = useState<StaffCategory>('TOP_ADMINISTRATION');
  const [modal, setModal]         = useState<Partial<StaffMember> | null>(null);
  const [toast, setToast]         = useState<{ msg: string; ok: boolean } | null>(null);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/admin/staff');
      if (r.ok) setAll(await r.json() as StaffMember[]);
      else showToast(`Load failed (HTTP ${r.status})`, false);
    } catch { showToast('Network error loading staff', false); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const members = all.filter(s => s.category === activeTab).sort((a, b) => a.order_index - b.order_index);

  const remove = async (id: string) => {
    if (!confirm('Delete this staff member?')) return;
    const r = await fetch(`/api/admin/staff/${id}`, { method: 'DELETE' }).catch(() => null);
    if (r?.ok) { showToast('Deleted'); await load(); }
    else { const e = await r?.json().catch(() => ({})) as { error?: string }; showToast('Delete failed: ' + (e?.error ?? 'Server error'), false); }
  };

  const save = async (form: Partial<StaffMember>) => {
    try {
      const r = await fetch(form.id ? `/api/admin/staff/${form.id}` : '/api/admin/staff', {
        method: form.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({})) as { error?: string };
        showToast('Save failed: ' + (err.error ?? `HTTP ${r.status}`), false);
        return;
      }
      showToast('Saved — staff page updated!');
      setModal(null);
      await load();
    } catch { showToast('Network error — please try again', false); }
  };

  return (
    <div>
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold ${toast.ok ? 'bg-green-700 text-white' : 'bg-red-600 text-white'}`}>
          {toast.ok ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink" style={{ fontFamily: 'Cormorant Garamond, serif' }}>Staff Manager</h1>
          <p className="text-brand-muted text-sm">{all.length} total staff across 6 categories</p>
        </div>
        <button onClick={() => setModal({ category: activeTab })}
          className="flex items-center gap-2 bg-brand-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-blue-700 transition-colors">
          <Plus className="w-4 h-4" /> Add Member
        </button>
      </div>

      {/* Category tabs */}
      <div className="bg-white rounded-xl border border-brand-blue-100 mb-5 overflow-x-auto">
        <div className="flex min-w-max">
          {TABS.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-4 py-3 text-sm font-semibold border-b-2 transition-all flex-shrink-0 ${activeTab === tab.key ? 'border-brand-blue-600 text-brand-ink' : 'border-transparent text-brand-body hover:text-brand-ink'}`}>
              <span>{tab.emoji}</span>
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="ml-1 text-xs bg-brand-blue-50 text-brand-ink px-1.5 py-0.5 rounded-full font-bold">
                {all.filter(s => s.category === tab.key).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-brand-blue-100 p-12 text-center text-brand-muted">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-40" />
          <p className="text-sm">Loading from Supabase…</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {members.map(member => (
            <div key={member.id} className={`bg-white rounded-xl border overflow-hidden shadow-sm ${!member.is_active ? 'opacity-60' : 'border-brand-blue-100'}`}>
              <div className="relative h-44 bg-brand-blue-50">
                {member.image_url && <Image src={member.image_url} alt={member.name} fill className="object-cover" sizes="20vw" />}
              </div>
              <div className="p-3">
                <p className="font-bold text-brand-ink text-xs leading-tight">{member.name}</p>
                <p className="text-brand-blue-700 text-[11px] mt-0.5 truncate">{member.title}</p>
                {member.department && <p className="text-brand-muted text-[11px]">{member.department}</p>}
                <div className="flex items-center gap-1 mt-2">
                  <button onClick={() => setModal(member)}
                    className="flex-1 flex items-center justify-center gap-1 border border-brand-blue-100 text-brand-body py-1 rounded-lg text-[11px] hover:bg-brand-blue-50">
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  <button onClick={() => remove(member.id)} className="p-1 rounded-lg text-brand-red-500 hover:bg-red-50">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {members.length === 0 && (
            <div className="col-span-full bg-white rounded-xl border border-dashed border-brand-blue-100 p-10 text-center text-brand-muted text-sm">
              No members in this category yet. Click &ldquo;Add Member&rdquo; to add one.
            </div>
          )}
        </div>
      )}

      {modal && <Modal member={modal} activeTab={activeTab} onClose={() => setModal(null)} onSave={save} />}
    </div>
  );
}
