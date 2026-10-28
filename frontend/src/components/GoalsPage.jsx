import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { goalAPI } from '../api';
import { formatCurrency } from '../utils/currency';
import MoneySackLoader from './MoneySackLoader';

const fresh = () => ({ name: '', target_amount: '', current_amount: '0', target_date: '', notes: '' });

export default function GoalsPage() {
  const [goals, setGoals] = useState([]);
  const [form, setForm] = useState(fresh());
  const [editingId, setEditingId] = useState(null);
  const [contributions, setContributions] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => { setLoading(true); try { const res = await goalAPI.list(); setGoals(res.data); } catch (err) { setError(err.response?.data?.detail || 'Could not load goals'); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);
  const totals = useMemo(() => goals.reduce((acc, goal) => ({ saved: acc.saved + Number(goal.current_amount), target: acc.target + Number(goal.target_amount) }), { saved: 0, target: 0 }), [goals]);
  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault(); setError(''); setSaving(true);
    const payload = { ...form, target_amount: Number(form.target_amount), current_amount: Number(form.current_amount), target_date: form.target_date || null, notes: form.notes || null };
    try { if (editingId) await goalAPI.update(editingId, payload); else await goalAPI.create(payload); setEditingId(null); setForm(fresh()); await load(); }
    catch (err) { setError(err.response?.data?.detail || 'Could not save goal'); }
    finally { setSaving(false); }
  };
  const edit = (goal) => { setEditingId(goal.id); setForm({ ...goal, target_amount: String(goal.target_amount), current_amount: String(goal.current_amount), target_date: goal.target_date || '', notes: goal.notes || '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const remove = async (goal) => { if (!window.confirm(`Delete goal “${goal.name}”?`)) return; try { await goalAPI.delete(goal.id); await load(); } catch (err) { setError(err.response?.data?.detail || 'Could not delete goal'); } };
  const contribute = async (goal) => {
    const amount = Number(contributions[goal.id]);
    if (!Number.isFinite(amount) || amount <= 0) return;
    try { await goalAPI.contribute(goal.id, amount); setContributions((old) => ({ ...old, [goal.id]: '' })); await load(); }
    catch (err) { setError(err.response?.data?.detail || 'Could not add contribution'); }
  };

  return <div className="space-y-6">
    <section className="grid sm:grid-cols-2 gap-4"><div className="glass-card p-5"><p className="text-xs uppercase tracking-wider font-bold text-slate-500">Saved toward goals</p><p className="text-2xl font-black mt-2">{formatCurrency(totals.saved)}</p></div><div className="glass-card p-5"><p className="text-xs uppercase tracking-wider font-bold text-slate-500">Total goal amount</p><p className="text-2xl font-black mt-2">{formatCurrency(totals.target)}</p></div></section>
    <form onSubmit={submit} className="glass-card p-6 space-y-4">
      <div className="flex items-center gap-2"><Plus className="w-4 h-4 text-emerald-600"/><h2 className="font-extrabold">{editingId ? 'Edit goal' : 'Create a goal'}</h2></div>
      {error && <p role="alert" className="text-sm text-rose-600 font-semibold">{error}</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="text-xs font-bold text-slate-600">Goal name<input required maxLength={100} value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="Emergency fund" className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">Target amount<input required type="number" min="0.01" step="0.01" value={form.target_amount} onChange={(e) => setField('target_amount', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">Already saved<input type="number" min="0" step="0.01" value={form.current_amount} onChange={(e) => setField('current_amount', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">Target date<input type="date" value={form.target_date} onChange={(e) => setField('target_date', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
      </div>
      <label className="block text-xs font-bold text-slate-600">Notes<textarea rows={2} maxLength={2000} value={form.notes} onChange={(e) => setField('notes', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm resize-y"/></label>
      <div className="flex justify-end gap-2"><button type="button" onClick={() => { setForm(fresh()); setEditingId(null); }} className="btn-secondary px-4 py-2 rounded-xl text-xs font-bold">Clear</button><button disabled={saving} className="btn-primary px-4 py-2 rounded-xl text-xs font-bold">{saving ? <MoneySackLoader variant="tiny" label="Saving" /> : editingId ? 'Save changes' : 'Create goal'}</button></div>
    </form>
    <section className="space-y-3"><h2 className="font-extrabold text-slate-800">Your goals</h2>{loading ? <div className="glass-card"><MoneySackLoader variant="card" label="Loading your goals" detail="Checking your progress" /></div> : goals.length === 0 ? <div className="glass-card p-8 text-center text-slate-500">No goals yet. Create a savings target above.</div> : <div className="grid lg:grid-cols-2 gap-4">{goals.map((goal) => {
      const pct = Math.min(100, Number(goal.current_amount) / Number(goal.target_amount) * 100);
      return <article key={goal.id} className="glass-card p-5 space-y-4"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3"><div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700"><Target className="w-5 h-5"/></div><div><h3 className="font-extrabold">{goal.name}</h3>{goal.target_date && <p className="text-xs text-slate-500 mt-1 flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5"/>Target {goal.target_date}</p>}</div></div><div className="flex gap-1"><button onClick={() => edit(goal)} title="Edit goal" className="btn-secondary p-2 rounded-xl"><Pencil className="w-4 h-4"/></button><button onClick={() => remove(goal)} title="Delete goal" className="btn-secondary p-2 rounded-xl text-rose-600"><Trash2 className="w-4 h-4"/></button></div></div>
        <div className="flex justify-between text-sm font-bold"><span>{formatCurrency(goal.current_amount)} saved</span><span className="text-slate-500">{formatCurrency(goal.target_amount)}</span></div><div className="h-2.5 rounded-full bg-slate-200 overflow-hidden"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }}/></div><p className="text-xs text-slate-500">{pct.toFixed(0)}% complete{goal.notes ? ` · ${goal.notes}` : ''}</p>
        <div className="flex gap-2"><input type="number" min="0.01" step="0.01" placeholder="Contribution" value={contributions[goal.id] || ''} onChange={(e) => setContributions((old) => ({ ...old, [goal.id]: e.target.value }))} className="glass-input min-w-0 flex-1 px-3 py-2 rounded-xl text-sm"/><button onClick={() => contribute(goal)} className="btn-primary px-3 py-2 rounded-xl text-xs font-bold">Add savings</button></div>
      </article>;
    })}</div>}</section>
  </div>;
}
