import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Check, Pencil, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { subscriptionAPI } from '../api';
import { formatCurrency } from '../utils/currency';
import MoneySackLoader from './MoneySackLoader';

const today = () => new Date().toISOString().slice(0, 10);
const emptyForm = () => ({ name: '', amount: '', category: 'Subscriptions', frequency: 'monthly', start_date: today(), next_due_date: today(), active: true });

export default function SubscriptionsPage({ onDataChanged }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try { const res = await subscriptionAPI.list(); setItems(res.data); }
    catch (err) { setError(err.response?.data?.detail || 'Could not load subscriptions'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const monthlyTotal = useMemo(() => items.filter((item) => item.active).reduce((sum, item) => sum + Number(item.amount) * ({ weekly: 52 / 12, monthly: 1, yearly: 1 / 12 }[item.frequency]), 0), [items]);
  const updateField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault(); setError(''); setSaving(true);
    const payload = { ...form, amount: Number(form.amount) };
    try {
      if (editingId) await subscriptionAPI.update(editingId, payload);
      else await subscriptionAPI.create(payload);
      setForm(emptyForm()); setEditingId(null); await load();
    } catch (err) { setError(err.response?.data?.detail || 'Could not save subscription'); }
    finally { setSaving(false); }
  };

  const edit = (item) => { setEditingId(item.id); setForm({ ...item, amount: String(item.amount) }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const remove = async (item) => {
    if (!window.confirm(`Delete ${item.name}?`)) return;
    try { await subscriptionAPI.delete(item.id); await load(); }
    catch (err) { setError(err.response?.data?.detail || 'Could not delete subscription'); }
  };
  const pay = async (item) => {
    try { await subscriptionAPI.pay(item.id, item.next_due_date); await load(); await onDataChanged?.(); }
    catch (err) { setError(err.response?.data?.detail || 'Could not record payment'); }
  };
  const toggleActive = async (item) => {
    try { await subscriptionAPI.update(item.id, { active: !item.active }); await load(); }
    catch (err) { setError(err.response?.data?.detail || 'Could not update subscription'); }
  };

  return <div className="space-y-6">
    <section className="grid sm:grid-cols-2 gap-4">
      <div className="glass-card p-5"><p className="text-xs uppercase tracking-wider font-bold text-slate-500">Active subscriptions</p><p className="text-2xl font-black mt-2">{items.filter((item) => item.active).length}</p></div>
      <div className="glass-card p-5"><p className="text-xs uppercase tracking-wider font-bold text-slate-500">Estimated monthly cost</p><p className="text-2xl font-black mt-2">{formatCurrency(monthlyTotal)}</p></div>
    </section>

    <form onSubmit={submit} className="glass-card p-6 space-y-4">
      <div className="flex items-center gap-2"><Plus className="w-4 h-4 text-emerald-600"/><h2 className="font-extrabold">{editingId ? 'Edit subscription' : 'Add subscription'}</h2></div>
      {error && <p role="alert" className="text-sm text-rose-600 font-semibold">{error}</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <label className="text-xs font-bold text-slate-600">Service<input required maxLength={100} value={form.name} onChange={(e) => updateField('name', e.target.value)} placeholder="Music, internet, rent…" className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">Amount<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => updateField('amount', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">Frequency<select value={form.frequency} onChange={(e) => updateField('frequency', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></label>
        <label className="text-xs font-bold text-slate-600">Category<input maxLength={50} value={form.category} onChange={(e) => updateField('category', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">First due date<input required type="date" value={form.start_date} onChange={(e) => { updateField('start_date', e.target.value); if (!editingId) updateField('next_due_date', e.target.value); }} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">Next due date<input required type="date" value={form.next_due_date} onChange={(e) => updateField('next_due_date', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
      </div>
      <div className="flex justify-end gap-2"><button type="button" onClick={() => { setForm(emptyForm()); setEditingId(null); }} className="btn-secondary px-4 py-2 rounded-xl text-xs font-bold">Clear</button><button disabled={saving} className="btn-primary px-4 py-2 rounded-xl text-xs font-bold">{saving ? <MoneySackLoader variant="tiny" label="Saving" /> : editingId ? 'Save changes' : 'Add subscription'}</button></div>
    </form>

    <section className="space-y-3">
      <h2 className="font-extrabold text-slate-800">Your subscriptions</h2>
      {loading ? <div className="glass-card"><MoneySackLoader variant="card" label="Loading subscriptions" detail="Checking upcoming bills" /></div> : items.length === 0 ? <div className="glass-card p-8 text-center text-slate-500">No subscriptions yet. Add recurring bills and services above.</div> : items.map((item) => {
        const overdue = item.next_due_date < today();
        return <article key={item.id} className="glass-card p-5 flex flex-col lg:flex-row lg:items-center gap-4 justify-between">
          <div className="flex items-start gap-3"><div className="p-2.5 rounded-xl bg-amber-100 text-amber-700"><CalendarClock className="w-5 h-5"/></div><div><h3 className="font-extrabold">{item.name}</h3><p className="text-xs text-slate-500 mt-1">{item.category} · {item.frequency} · {formatCurrency(item.amount)}</p><p className={`text-xs font-bold mt-2 ${overdue ? 'text-rose-600' : 'text-slate-600'}`}>{overdue ? 'Overdue' : 'Next due'}: {item.next_due_date}</p></div></div>
          <div className="flex flex-wrap gap-2"><button onClick={() => pay(item)} disabled={!item.active} className="btn-primary inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold disabled:opacity-40"><Check className="w-3.5 h-3.5"/>Record payment</button><button onClick={() => toggleActive(item)} title={item.active ? 'Pause' : 'Resume'} className="btn-secondary p-2 rounded-xl">{item.active ? <Pause className="w-4 h-4"/> : <Play className="w-4 h-4"/>}</button><button onClick={() => edit(item)} title="Edit" className="btn-secondary p-2 rounded-xl"><Pencil className="w-4 h-4"/></button><button onClick={() => remove(item)} title="Delete" className="btn-secondary p-2 rounded-xl text-rose-600"><Trash2 className="w-4 h-4"/></button></div>
        </article>;
      })}
    </section>
  </div>;
}
