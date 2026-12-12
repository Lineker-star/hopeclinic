'use client';
import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Star, X, Eye, EyeOff } from 'lucide-react';
import { Field, ImageUpload, SaveButton, Toggle, inputCls } from '@/components/admin/ui';
import { testimonials as SEED } from '@/data/testimonials';

interface Testimonial {
  id?: string; patient_name: string; patient_location?: string; content: string; rating: number;
  image_url?: string; is_active: boolean; is_featured: boolean; order_index: number;
}
const BLANK: Testimonial = { patient_name: '', patient_location: '', content: '', rating: 5, image_url: '', is_active: true, is_featured: false, order_index: 0 };

export default function TestimonialsManager() {
  const [rows, setRows] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Testimonial | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    fetch('/api/admin/testimonials')
      .then(r => (r.ok ? r.json() : []))
      .then(d => setRows(Array.isArray(d) ? d : []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const save = async () => {
    if (!editing) return;
    if (editing.patient_name.trim().length < 2 || editing.content.trim().length < 10) { setError('Name and a testimonial of at least 10 characters are required.'); return; }
    setSaving(true); setError('');
    const url = editing.id ? `/api/admin/testimonials/${editing.id}` : '/api/admin/testimonials';
    const res = await fetch(url, { method: editing.id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) }).catch(() => null);
    setSaving(false);
    if (res?.ok) { setEditing(null); load(); }
    else { const d = await res?.json().catch(() => ({})); setError(res?.status === 503 ? 'Database not available — cannot save.' : d?.error || 'Save failed'); }
  };

  const remove = async (t: Testimonial) => {
    if (!t.id || !confirm(`Delete the testimonial from ${t.patient_name}? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/testimonials/${t.id}`, { method: 'DELETE' });
    if (res.ok) load(); else alert('Delete failed');
  };

  const toggleActive = async (t: Testimonial) => {
    if (!t.id) return;
    await fetch(`/api/admin/testimonials/${t.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_active: !t.is_active }) });
    load();
  };

  const importSeed = async () => {
    if (!confirm(`Import the ${SEED.length} built-in testimonials into the database?`)) return;
    for (const [i, t] of SEED.entries()) {
      await fetch('/api/admin/testimonials', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        patient_name: t.name, patient_location: t.location, content: t.text, rating: t.rating, image_url: t.imageUrl || null, is_active: true, order_index: i,
      }) });
    }
    load();
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink" style={{ fontFamily: 'Cormorant Garamond, serif' }}>Testimonials</h1>
          <p className="text-sm text-brand-muted">Patient stories shown on the homepage. Hidden ones stay saved but are not displayed.</p>
        </div>
        <button onClick={() => { setEditing({ ...BLANK, order_index: rows.length }); setError(''); }}
          className="inline-flex items-center gap-2 bg-brand-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-brand-blue-700">
          <Plus className="w-4 h-4" /> Add testimonial
        </button>
      </div>

      {loading ? <div className="h-40 bg-white rounded-xl animate-pulse" /> : rows.length === 0 ? (
        <div className="bg-white rounded-xl border border-brand-blue-100 p-10 text-center">
          <p className="text-brand-ink font-semibold">No testimonials in the database yet</p>
          <p className="text-sm text-brand-muted mt-1">The homepage currently shows the built-in testimonials.</p>
          <button onClick={importSeed} className="mt-4 text-sm font-semibold text-brand-blue-700 underline">Import built-in testimonials to edit them</button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {rows.map(t => (
            <div key={t.id} className={`bg-white rounded-xl border p-4 ${t.is_active ? 'border-brand-blue-100' : 'border-dashed border-brand-blue-100 opacity-60'}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-brand-ink">{t.patient_name} {t.is_featured && <span className="ml-1 text-[10px] font-bold bg-brand-yellow-400 text-brand-ink px-1.5 py-0.5 rounded">FEATURED</span>}</p>
                  <p className="text-xs text-brand-muted">{t.patient_location}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => toggleActive(t)} className="p-1.5 text-brand-muted hover:text-brand-ink" title={t.is_active ? 'Hide' : 'Show'}>{t.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}</button>
                  <button onClick={() => { setEditing(t); setError(''); }} className="p-1.5 text-brand-muted hover:text-brand-ink" title="Edit"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => remove(t)} className="p-1.5 text-brand-muted hover:text-brand-red-500" title="Delete"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <div className="flex gap-0.5 my-2">{[1, 2, 3, 4, 5].map(i => <Star key={i} className={`w-3.5 h-3.5 ${i <= t.rating ? 'text-brand-yellow-500 fill-brand-yellow-400' : 'text-brand-blue-100'}`} />)}</div>
              <p className="text-sm text-brand-body line-clamp-3">{t.content}</p>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg text-brand-ink">{editing.id ? 'Edit' : 'New'} testimonial</h2>
              <button onClick={() => setEditing(null)} aria-label="Close"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Patient name *"><input className={inputCls} value={editing.patient_name} onChange={e => setEditing({ ...editing, patient_name: e.target.value })} /></Field>
              <Field label="Location"><input className={inputCls} value={editing.patient_location ?? ''} onChange={e => setEditing({ ...editing, patient_location: e.target.value })} /></Field>
            </div>
            <Field label="Testimonial *"><textarea rows={5} className={inputCls} value={editing.content} onChange={e => setEditing({ ...editing, content: e.target.value })} /></Field>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Rating">
                <select className={inputCls} value={editing.rating} onChange={e => setEditing({ ...editing, rating: Number(e.target.value) })}>
                  {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>)}
                </select>
              </Field>
              <Field label="Display order"><input type="number" className={inputCls} value={editing.order_index} onChange={e => setEditing({ ...editing, order_index: Number(e.target.value) })} /></Field>
            </div>
            <ImageUpload value={editing.image_url ?? ''} onChange={v => setEditing({ ...editing, image_url: v })} folder="testimonials" label="Photo (optional)" />
            <div className="flex flex-col gap-2">
              <Toggle checked={editing.is_active} onChange={v => setEditing({ ...editing, is_active: v })} label="Visible on the website" />
              <Toggle checked={editing.is_featured} onChange={v => setEditing({ ...editing, is_featured: v })} label="Featured" />
            </div>
            {error && <p className="text-sm text-brand-red-500">{error}</p>}
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-brand-blue-100 text-sm">Cancel</button>
              <SaveButton saving={saving} onClick={save} label={editing.id ? 'Save' : 'Create'} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
