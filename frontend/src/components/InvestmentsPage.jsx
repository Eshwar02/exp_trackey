import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Pencil, Plus, TrendingUp, Trash2 } from 'lucide-react';
import { investmentAPI } from '../api';
import { formatCurrency } from '../utils/currency';
import MoneySackLoader from './MoneySackLoader';

const fresh = () => ({ name: '', asset_type: 'mutual_fund', invested_amount: '', current_value: '', quantity: '', purchase_date: '', notes: '' });
const TYPES = { stock: 'Stock', mutual_fund: 'Mutual fund', fixed_deposit: 'Fixed deposit', crypto: 'Crypto', gold: 'Gold', other: 'Other' };

export default function InvestmentsPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(fresh());
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => { setLoading(true); try { const res = await investmentAPI.list(); setItems(res.data); } catch (err) { setError(err.response?.data?.detail || 'Could not load investments'); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);
  const totals = useMemo(() => items.reduce((acc, item) => ({ invested: acc.invested + Number(item.invested_amount), current: acc.current + Number(item.current_value) }), { invested: 0, current: 0 }), [items]);
  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault(); setError(''); setSaving(true);
    const payload = { ...form, invested_amount: Number(form.invested_amount), current_value: Number(form.current_value), quantity: form.quantity ? Number(form.quantity) : null, purchase_date: form.purchase_date || null, notes: form.notes || null };
    try { if (editingId) await investmentAPI.update(editingId, payload); else await investmentAPI.create(payload); setEditingId(null); setForm(fresh()); await load(); }
    catch (err) { setError(err.response?.data?.detail || 'Could not save investment'); }
    finally { setSaving(false); }
  };
  const edit = (item) => { setEditingId(item.id); setForm({ ...item, invested_amount: String(item.invested_amount), current_value: String(item.current_value), quantity: item.quantity ?? '', purchase_date: item.purchase_date || '', notes: item.notes || '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const remove = async (item) => { if (!window.confirm(`Delete investment “${item.name}”?`)) return; try { await investmentAPI.delete(item.id); await load(); } catch (err) { setError(err.response?.data?.detail || 'Could not delete investment'); } };
  const gain = totals.current - totals.invested;
  const gainPct = totals.invested ? gain / totals.invested * 100 : 0;

  return <div className="space-y-6">
    <section className="grid sm:grid-cols-3 gap-4"><div className="glass-card p-5"><p className="text-xs uppercase tracking-wider font-bold text-slate-500">Invested</p><p className="text-2xl font-black mt-2">{formatCurrency(totals.invested)}</p></div><div className="glass-card p-5"><p className="text-xs uppercase tracking-wider font-bold text-slate-500">Current value</p><p className="text-2xl font-black mt-2">{formatCurrency(totals.current)}</p></div><div className="glass-card p-5"><p className="text-xs uppercase tracking-wider font-bold text-slate-500">Gain / loss</p><p className={`text-2xl font-black mt-2 ${gain >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{gain >= 0 ? '+' : '−'}{formatCurrency(Math.abs(gain))}</p><p className="text-xs text-slate-500 mt-1">{gainPct >= 0 ? '+' : ''}{gainPct.toFixed(2)}%</p></div></section>
    <form onSubmit={submit} className="glass-card p-6 space-y-4">
      <div className="flex items-center gap-2"><Plus className="w-4 h-4 text-emerald-600"/><h2 className="font-extrabold">{editingId ? 'Edit investment' : 'Add investment'}</h2></div>
      {error && <p role="alert" className="text-sm text-rose-600 font-semibold">{error}</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <label className="text-xs font-bold text-slate-600">Investment name<input required maxLength={100} value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="Index fund" className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">Asset type<select value={form.asset_type} onChange={(e) => setField('asset_type', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm">{Object.entries(TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="text-xs font-bold text-slate-600">Amount invested<input required type="number" min="0.01" step="0.01" value={form.invested_amount} onChange={(e) => setField('invested_amount', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">Current value<input required type="number" min="0" step="0.01" value={form.current_value} onChange={(e) => setField('current_value', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">Units / quantity (optional)<input type="number" min="0.000001" step="0.000001" value={form.quantity} onChange={(e) => setField('quantity', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">Purchase date<input type="date" value={form.purchase_date} onChange={(e) => setField('purchase_date', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
      </div>
      <label className="block text-xs font-bold text-slate-600">Notes<textarea rows={2} maxLength={2000} value={form.notes} onChange={(e) => setField('notes', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm resize-y"/></label>
      <div className="flex justify-end gap-2"><button type="button" onClick={() => { setEditingId(null); setForm(fresh()); }} className="btn-secondary px-4 py-2 rounded-xl text-xs font-bold">Clear</button><button disabled={saving} className="btn-primary px-4 py-2 rounded-xl text-xs font-bold">{saving ? <MoneySackLoader variant="tiny" label="Saving" /> : editingId ? 'Save changes' : 'Add investment'}</button></div>
    </form>
    <section className="space-y-3"><h2 className="font-extrabold text-slate-800">Your investments</h2>{loading ? <div className="glass-card"><MoneySackLoader variant="card" label="Loading your investments" detail="Updating your portfolio" /></div> : items.length === 0 ? <div className="glass-card p-8 text-center text-slate-500">No investments tracked yet.</div> : <div className="grid lg:grid-cols-2 gap-4">{items.map((item) => {
      const change = Number(item.current_value) - Number(item.invested_amount);
      return <article key={item.id} className="glass-card p-5"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3"><div className="p-2.5 rounded-xl bg-indigo-100 text-indigo-700"><TrendingUp className="w-5 h-5"/></div><div><h3 className="font-extrabold">{item.name}</h3><p className="text-xs text-slate-500 mt-1">{TYPES[item.asset_type] || item.asset_type}{item.quantity ? ` · ${item.quantity} units` : ''}{item.purchase_date ? ` · Since ${item.purchase_date}` : ''}</p></div></div><div className="flex gap-1"><button onClick={() => edit(item)} title="Edit investment" className="btn-secondary p-2 rounded-xl"><Pencil className="w-4 h-4"/></button><button onClick={() => remove(item)} title="Delete investment" className="btn-secondary p-2 rounded-xl text-rose-600"><Trash2 className="w-4 h-4"/></button></div></div><div className="mt-5 flex justify-between gap-4"><div><p className="text-[10px] uppercase font-bold tracking-wide text-slate-500">Current</p><p className="font-black mt-1">{formatCurrency(item.current_value)}</p></div><div className="text-right"><p className="text-[10px] uppercase font-bold tracking-wide text-slate-500">Return</p><p className={`inline-flex items-center gap-1 font-black mt-1 ${change >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{change >= 0 ? <ArrowUpRight className="w-4 h-4"/> : <ArrowDownRight className="w-4 h-4"/>}{formatCurrency(Math.abs(change))}</p></div></div>{item.notes && <p className="text-xs text-slate-500 mt-3">{item.notes}</p>}</article>;
    })}</div>}</section>
  </div>;
}
