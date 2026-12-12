'use client';
import { useEffect, useState, useCallback } from 'react';
import { Mail, MailOpen, Trash2, MessageSquare, RefreshCw, Search, Reply, CheckCircle, AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface Message {
  id: string; name: string; email: string; phone?: string;
  subject?: string; message: string; language: string;
  is_read: boolean; is_replied: boolean; admin_notes?: string;
  created_at: string;
}


export default function ContactManager() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [selected, setSelected] = useState<Message | null>(null);
  const [filter,   setFilter]   = useState('ALL');
  const [search,   setSearch]   = useState('');
  const [noteText, setNoteText] = useState('');
  const [saving,   setSaving]   = useState(false);
  const [toast,    setToast]    = useState<{ msg: string; ok: boolean } | null>(null);

  const showToast = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3000); };

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`/api/admin/contact${filter !== 'ALL' ? `?filter=${filter}` : ''}`);
      if (r.ok) setMessages(await r.json() as Message[]);
      else showToast(r.status === 503 ? 'Database not available' : `Load failed (HTTP ${r.status})`, false);
    } catch { showToast('Network error loading messages', false); }
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    fetchMessages();
    // Real-time for new incoming messages
    const sb = createClient();
    const channel = sb?.channel('contact_admin')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'contact_messages' }, () => { fetchMessages(); })
      .subscribe();
    const poll = setInterval(fetchMessages, 60_000);
    return () => { clearInterval(poll); if (sb && channel) sb.removeChannel(channel); };
  }, [fetchMessages]);

  const markRead = async (id: string) => {
    const r = await fetch(`/api/admin/contact/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_read: true }),
    }).catch(() => null);
    if (r?.ok) await fetchMessages();
  };

  const markReplied = async (id: string) => {
    const r = await fetch(`/api/admin/contact/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_replied: true }),
    }).catch(() => null);
    if (r?.ok) { showToast('Marked as replied'); await fetchMessages(); }
    else showToast('Failed to update', false);
  };

  const deleteMsg = async (id: string) => {
    if (!confirm('Delete this message?')) return;
    const r = await fetch(`/api/admin/contact/${id}`, { method: 'DELETE' }).catch(() => null);
    if (r?.ok) {
      if (selected?.id === id) setSelected(null);
      showToast('Deleted');
      await fetchMessages();
    } else showToast('Delete failed', false);
  };

  const saveNote = async () => {
    if (!selected) return;
    setSaving(true);
    const r = await fetch(`/api/admin/contact/${selected.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ admin_notes: noteText }),
    }).catch(() => null);
    if (r?.ok) { showToast('Note saved'); await fetchMessages(); }
    else showToast('Save failed', false);
    setSaving(false);
  };

  const openMessage = (msg: Message) => {
    setSelected(msg); setNoteText(msg.admin_notes ?? '');
    if (!msg.is_read) markRead(msg.id);
  };

  const unread   = messages.filter(m => !m.is_read).length;
  const unreplied = messages.filter(m => !m.is_replied).length;

  const filtered = messages.filter(m => {
    const isNews = m.subject === 'Newsletter Subscription';
    const matchFilter = filter === 'ALL' || (filter === 'NEWSLETTER' ? isNews : filter === 'UNREAD' ? !m.is_read : filter === 'REPLIED' ? m.is_replied : !m.is_replied);
    const matchSearch = !search || m.name.toLowerCase().includes(search.toLowerCase()) || m.email.toLowerCase().includes(search.toLowerCase()) || (m.subject ?? '').toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  return (
    <div>
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold ${toast.ok ? 'bg-green-700 text-white' : 'bg-red-600 text-white'}`}>
          {toast.ok ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-brand-ink" style={{ fontFamily: 'Cormorant Garamond, serif' }}>Contact Messages</h1>
        <p className="text-brand-muted text-sm">{unread} unread · {unreplied} awaiting reply · {messages.length} total</p>
      </div>

      {/* Filters & search */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        {[['ALL', `All (${messages.length})`], ['UNREAD', `Unread (${unread})`], ['UNREPLIED', `Unreplied (${unreplied})`], ['REPLIED', 'Replied'], ['NEWSLETTER', 'Newsletter']].map(([val, label]) => (
          <button key={val} onClick={() => setFilter(val)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${filter === val ? 'bg-brand-blue-600 text-white' : 'bg-white text-brand-body border border-brand-blue-100 hover:border-brand-blue-600'}`}>
            {label}
          </button>
        ))}
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search messages…"
            className="w-full pl-9 pr-4 py-2 border border-brand-blue-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600" />
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Message list */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-brand-blue-100 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-brand-muted"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-40" /></div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-brand-muted text-sm">No messages match your filter.</div>
          ) : (
            <div className="divide-y divide-brand-blue-100">
              {filtered.map(msg => (
                <div key={msg.id} onClick={() => openMessage(msg)}
                  className={`flex items-start gap-3 px-4 py-4 cursor-pointer transition-colors ${selected?.id === msg.id ? 'bg-brand-blue-50' : msg.is_read ? 'hover:bg-surface-soft' : 'bg-amber-50/40 hover:bg-amber-50'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${!msg.is_read ? 'bg-brand-blue-600' : 'bg-brand-blue-50'}`}>
                    {msg.is_read ? <MailOpen className="w-4 h-4 text-brand-muted" /> : <Mail className="w-4 h-4 text-white" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className={`text-sm truncate ${!msg.is_read ? 'font-bold text-brand-ink' : 'font-medium text-brand-body'}`}>{msg.name}</p>
                      <span className="text-[10px] text-brand-muted flex-shrink-0">
                        {new Date(msg.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                    {msg.subject && <p className="text-xs text-brand-body truncate">{msg.subject}</p>}
                    <p className="text-xs text-brand-muted truncate">{msg.message.slice(0, 60)}…</p>
                    <div className="flex items-center gap-2 mt-1">
                      {!msg.is_read && <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-semibold">New</span>}
                      {msg.is_replied && <span className="text-[10px] bg-green-100 text-green-800 px-1.5 py-0.5 rounded-full font-semibold">Replied</span>}
                      <span className="text-[10px] text-brand-muted uppercase">{msg.language}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Message detail */}
        <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-brand-blue-100 p-6">
          {selected ? (
            <>
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="font-bold text-brand-ink text-lg" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{selected.name}</h2>
                  <p className="text-brand-muted text-sm">{selected.email}</p>
                  {selected.phone && <p className="text-brand-muted text-sm">{selected.phone}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-brand-muted">{new Date(selected.created_at).toLocaleString()}</span>
                  <button onClick={() => deleteMsg(selected.id)}
                    className="p-2 rounded-lg text-brand-red-500 hover:bg-red-50 transition-colors"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>

              {selected.subject && (
                <p className="font-semibold text-sm text-brand-ink mb-3">Re: {selected.subject}</p>
              )}

              {/* Message body */}
              <div className="bg-surface-soft rounded-xl p-4 text-sm text-brand-body leading-relaxed mb-5 whitespace-pre-wrap border border-brand-blue-100">
                {selected.message}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2 mb-5">
                <a href={`mailto:${selected.email}?subject=Re: ${encodeURIComponent(selected.subject ?? 'Your message to Hope Clinic')}`}
                  onClick={() => markReplied(selected.id)}
                  target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 bg-brand-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-blue-700 transition-colors">
                  <Reply className="w-4 h-4" /> Reply by Email
                </a>
                {!selected.is_replied && (
                  <button onClick={() => markReplied(selected.id)}
                    className="flex items-center gap-2 border border-green-300 text-green-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-50 transition-colors">
                    <Mail className="w-4 h-4" /> Mark as Replied
                  </button>
                )}
              </div>

              {/* Admin notes */}
              <div>
                <label className="block text-xs font-semibold text-brand-ink mb-1.5">Admin Notes (internal)</label>
                <textarea value={noteText} onChange={e => setNoteText(e.target.value)} rows={3}
                  className="w-full border border-brand-blue-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600 resize-none mb-2"
                  placeholder="Internal note for your team…" />
                <button onClick={saveNote} disabled={saving}
                  className="flex items-center gap-2 bg-brand-yellow-400 text-brand-ink px-4 py-2 rounded-lg text-sm font-bold hover:bg-brand-yellow-500 transition-colors disabled:opacity-60">
                  {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                  {saving ? 'Saving…' : 'Save Note'}
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full py-16 text-brand-muted">
              <MessageSquare className="w-12 h-12 mb-3 opacity-25" />
              <p className="text-sm">Select a message to read it</p>
              {unread > 0 && <p className="text-xs mt-1 text-amber-700 font-medium">{unread} unread message{unread > 1 ? 's' : ''}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
