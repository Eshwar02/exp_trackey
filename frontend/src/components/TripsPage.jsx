import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, Plus, Search, Trash2, Users } from 'lucide-react';
import { tripAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/currency';
import MoneySackLoader from './MoneySackLoader';

const localToday = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
const newTripForm = () => ({ name: '', location: '', start_date: '', end_date: '' });
const newExpenseForm = () => ({ title: '', amount: '', category: 'Food & Dining', date: localToday(), location: '', paid_by_user_id: '', notes: '' });

export default function TripsPage({ onDataChanged }) {
  const { user, updateTripUserId } = useAuth();
  const [trips, setTrips] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [profileId, setProfileId] = useState(user?.trip_user_id || '');
  const [editProfile, setEditProfile] = useState(false);
  const [tripForm, setTripForm] = useState(newTripForm());
  const [memberId, setMemberId] = useState('');
  const [memberPreview, setMemberPreview] = useState(null);
  const [expenseForm, setExpenseForm] = useState(newExpenseForm());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const refreshTrips = async (keepId = selectedId) => {
    const response = await tripAPI.list();
    const list = response.data;
    setTrips(list);
    const nextId = list.some((trip) => String(trip.id) === String(keepId)) ? String(keepId) : String(list[0]?.id || '');
    setSelectedId(nextId);
    return nextId;
  };

  const refreshDetail = async (id) => {
    if (!id) { setDetail(null); setExpenses([]); return; }
    const [tripResponse, expenseResponse] = await Promise.all([tripAPI.get(id), tripAPI.listExpenses(id)]);
    setDetail(tripResponse.data);
    setExpenses(expenseResponse.data);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await tripAPI.list();
        if (!active) return;
        const list = response.data;
        setTrips(list);
        const firstId = String(list[0]?.id || '');
        setSelectedId(firstId);
      } catch (err) { if (active) setError(err.response?.data?.detail || 'Could not load trips'); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => { setProfileId(user?.trip_user_id || ''); }, [user?.trip_user_id]);
  useEffect(() => {
    if (!selectedId) { setDetail(null); setExpenses([]); return; }
    let active = true;
    Promise.all([tripAPI.get(selectedId), tripAPI.listExpenses(selectedId)])
      .then(([tripResponse, expenseResponse]) => {
        if (active) { setDetail(tripResponse.data); setExpenses(expenseResponse.data); }
      })
      .catch((err) => { if (active) setError(err.response?.data?.detail || 'Could not load trip'); });
    return () => { active = false; };
  }, [selectedId]);

  const expenseTotal = useMemo(() => expenses.reduce((sum, item) => sum + Number(item.amount), 0), [expenses]);
  const setExpenseField = (field, value) => setExpenseForm((current) => ({ ...current, [field]: value }));

  const saveProfileId = async (event) => {
    event.preventDefault(); setError(''); setSaving(true);
    try { await updateTripUserId(profileId); setEditProfile(false); }
    catch (err) { setError(err.response?.data?.detail || err.message || 'Could not update your member ID'); }
    finally { setSaving(false); }
  };

  const createTrip = async (event) => {
    event.preventDefault(); setError(''); setSaving(true);
    const payload = { ...tripForm, start_date: tripForm.start_date || null, end_date: tripForm.end_date || null };
    try {
      const response = await tripAPI.create(payload);
      setTripForm(newTripForm());
      await refreshTrips(String(response.data.id));
    } catch (err) { setError(err.response?.data?.detail || 'Could not create trip'); }
    finally { setSaving(false); }
  };

  const searchMember = async (event) => {
    event.preventDefault(); setError(''); setMemberPreview(null);
    if (!selectedId || !memberId.trim()) return;
    try { const response = await tripAPI.searchMember(selectedId, memberId.trim()); setMemberPreview(response.data); }
    catch (err) { setError(err.response?.data?.detail || 'Could not find member'); }
  };

  const addMember = async () => {
    if (!selectedId || !memberPreview) return;
    setError(''); setSaving(true);
    try {
      await tripAPI.addMember(selectedId, memberPreview.trip_user_id);
      setMemberId(''); setMemberPreview(null); await refreshDetail(selectedId); await refreshTrips(selectedId);
    } catch (err) { setError(err.response?.data?.detail || 'Could not add member'); }
    finally { setSaving(false); }
  };

  const createExpense = async (event) => {
    event.preventDefault(); if (!selectedId) return;
    setError(''); setSaving(true);
    const payload = {
      ...expenseForm,
      amount: Number(expenseForm.amount),
      paid_by_user_id: Number(expenseForm.paid_by_user_id || user.id),
      location: expenseForm.location.trim() || detail?.location || null,
      notes: expenseForm.notes || null,
    };
    try {
      await tripAPI.createExpense(selectedId, payload);
      setExpenseForm({ ...newExpenseForm(), location: detail?.location || '' });
      await refreshDetail(selectedId); await refreshTrips(selectedId); await onDataChanged?.();
    } catch (err) { setError(err.response?.data?.detail || 'Could not add trip expense'); }
    finally { setSaving(false); }
  };

  const deleteTripExpense = async (item) => {
    if (!window.confirm(`Delete “${item.title}” from trip?`)) return;
    try { await tripAPI.deleteExpense(selectedId, item.id); await refreshDetail(selectedId); await refreshTrips(selectedId); await onDataChanged?.(); }
    catch (err) { setError(err.response?.data?.detail || 'Could not delete expense'); }
  };

  const deleteTrip = async () => {
    if (!detail || !window.confirm(`Delete trip “${detail.name}”? Trip expenses will stay in the payer’s personal transactions.`)) return;
    try { await tripAPI.delete(detail.id); setDetail(null); setExpenses([]); await refreshTrips(''); await onDataChanged?.(); }
    catch (err) { setError(err.response?.data?.detail || 'Could not delete trip'); }
  };

  return <div className="space-y-5">
    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div>}

    <section className="glass-card p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><p className="text-xs uppercase tracking-wider font-bold text-slate-500">Your member ID</p><p className="mt-1 font-mono font-extrabold text-slate-800">{user?.trip_user_id || 'Not assigned'}</p><p className="text-xs text-slate-500 mt-1">Share ID with trip members so they can add you.</p></div>
        {!editProfile ? <button onClick={() => setEditProfile(true)} className="btn-secondary px-4 py-2 rounded-xl text-xs font-bold">Edit ID</button> : <form onSubmit={saveProfileId} className="flex flex-wrap gap-2">
          <input required minLength={10} pattern="(?=(?:[^0-9]*[0-9]){1,3}[^0-9]*$)[A-Za-z][A-Za-z0-9]{9,}" value={profileId} onChange={(e) => setProfileId(e.target.value)} aria-label="Member ID" className="glass-input px-3 py-2 rounded-xl text-sm font-mono"/>
          <button disabled={saving} className="btn-primary px-3 py-2 rounded-xl text-xs font-bold">Save</button><button type="button" onClick={() => { setEditProfile(false); setProfileId(user?.trip_user_id || ''); }} className="btn-secondary px-3 py-2 rounded-xl text-xs font-bold">Cancel</button>
          <span className="basis-full text-[11px] text-slate-500">At least 10 characters, 1–3 numbers.</span>
        </form>}
      </div>
    </section>

    <section className="grid lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.8fr)] gap-5 items-start">
      <form onSubmit={createTrip} className="glass-card p-5 space-y-4">
        <div className="flex items-center gap-2"><Plus className="w-4 h-4 text-emerald-600"/><h2 className="font-extrabold">Create a trip</h2></div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-xs font-bold text-slate-600">Trip name<input required maxLength={100} value={tripForm.name} onChange={(e) => setTripForm({ ...tripForm, name: e.target.value })} placeholder="Summer weekend" className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
          <label className="text-xs font-bold text-slate-600">Location<input required maxLength={120} value={tripForm.location} onChange={(e) => setTripForm({ ...tripForm, location: e.target.value })} placeholder="Goa" className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
          <label className="text-xs font-bold text-slate-600">Start date<input type="date" value={tripForm.start_date} onChange={(e) => setTripForm({ ...tripForm, start_date: e.target.value })} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
          <label className="text-xs font-bold text-slate-600">End date<input type="date" value={tripForm.end_date} onChange={(e) => setTripForm({ ...tripForm, end_date: e.target.value })} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
        </div>
        <button disabled={saving} className="btn-primary px-4 py-2.5 rounded-xl text-xs font-bold">{saving ? <MoneySackLoader variant="tiny" label="Saving" /> : 'Create trip'}</button>
      </form>

      <div className="glass-card p-5 space-y-3">
        <h2 className="font-extrabold">Your trips</h2>
        {loading ? <MoneySackLoader variant="inline" label="Loading trips" detail="" /> : trips.length === 0 ? <p className="text-sm text-slate-500">Create a trip to start sharing expenses.</p> : <div className="space-y-2">{trips.map((trip) => <button key={trip.id} onClick={() => setSelectedId(String(trip.id))} className={`w-full text-left rounded-xl border px-3.5 py-3 transition-colors ${String(trip.id) === selectedId ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200/70 hover:bg-white/60'}`}><span className="flex justify-between gap-3"><span className="font-bold text-slate-800">{trip.name}</span><span className="text-xs font-bold text-slate-700">{formatCurrency(trip.total_spent)}</span></span><span className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin className="w-3 h-3"/>{trip.location}<span>·</span><Users className="w-3 h-3"/>{trip.member_count}</span></button>)}</div>}
      </div>
    </section>

    {detail && <>
      <section className="glass-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div><div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-emerald-600"/><h2 className="text-xl font-black text-slate-800">{detail.name}</h2></div><p className="text-sm text-slate-500 mt-1">{detail.location}{detail.start_date ? ` · ${detail.start_date}` : ''}{detail.end_date ? ` – ${detail.end_date}` : ''}</p></div>
          <div className="flex items-center gap-4"><div><p className="text-[10px] uppercase font-bold tracking-wide text-slate-500">Trip total</p><p className="font-black text-lg">{formatCurrency(expenseTotal)}</p></div>{detail.owner_user_id === user?.id && <button onClick={deleteTrip} className="text-xs font-bold text-rose-600 hover:text-rose-700">Delete trip</button>}</div>
        </div>

        <div className="border-t border-slate-200/70 pt-4"><div className="flex items-center gap-2 mb-3"><Users className="w-4 h-4 text-slate-500"/><h3 className="text-sm font-extrabold">Members</h3></div><div className="flex flex-wrap gap-2">{detail.members?.map((member) => <span key={member.user_id} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">{member.given_name}{member.user_id === detail.owner_user_id ? ' · owner' : ''}</span>)}</div></div>

        <form onSubmit={searchMember} className="border-t border-slate-200/70 pt-4 space-y-2">
          <label htmlFor="trip-member-id" className="block text-xs font-bold text-slate-600">Add person by member ID</label><div className="flex gap-2"><input id="trip-member-id" required minLength={10} value={memberId} onChange={(e) => { setMemberId(e.target.value); setMemberPreview(null); }} placeholder="Enter their Trackey ID" className="glass-input min-w-0 flex-1 px-3 py-2.5 rounded-xl text-sm font-mono"/><button disabled={saving} className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold"><Search className="w-3.5 h-3.5"/>Find</button></div>
          {memberPreview && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2.5"><p className="text-sm font-semibold text-slate-700">{memberPreview.given_name} <span className="font-mono text-xs text-slate-500">· {memberPreview.trip_user_id}</span></p><button type="button" disabled={saving} onClick={addMember} className="btn-primary px-3 py-2 rounded-lg text-xs font-bold">Add to trip</button></div>}
        </form>
      </section>

      <section className="grid lg:grid-cols-2 gap-5 items-start">
        <form onSubmit={createExpense} className="glass-card p-5 space-y-3">
          <h2 className="font-extrabold">Add trip expense</h2>
          <label className="block text-xs font-bold text-slate-600">What was it for?<input required maxLength={100} value={expenseForm.title} onChange={(e) => setExpenseField('title', e.target.value)} placeholder="Dinner, taxi…" className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
          <div className="grid grid-cols-2 gap-3"><label className="text-xs font-bold text-slate-600">Amount<input required type="number" min="0.01" step="0.01" value={expenseForm.amount} onChange={(e) => setExpenseField('amount', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label><label className="text-xs font-bold text-slate-600">Date<input required type="date" value={expenseForm.date} onChange={(e) => setExpenseField('date', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label></div>
          <div className="grid grid-cols-2 gap-3"><label className="text-xs font-bold text-slate-600">Category<select value={expenseForm.category} onChange={(e) => setExpenseField('category', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm">{['Food & Dining', 'Transportation', 'Housing & Utilities', 'Entertainment & Leisure', 'Healthcare', 'Shopping', 'Subscriptions', 'Other'].map((category) => <option key={category}>{category}</option>)}</select></label><label className="text-xs font-bold text-slate-600">Paid by<select value={expenseForm.paid_by_user_id || user?.id || ''} onChange={(e) => setExpenseField('paid_by_user_id', e.target.value)} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm">{detail.members?.map((member) => <option key={member.user_id} value={member.user_id}>{member.given_name}</option>)}</select></label></div>
          <label className="block text-xs font-bold text-slate-600">Location<input maxLength={120} value={expenseForm.location} onChange={(e) => setExpenseField('location', e.target.value)} placeholder={detail.location} className="glass-input mt-1 w-full px-3 py-2.5 rounded-xl text-sm"/></label>
          <button disabled={saving} className="btn-primary px-4 py-2.5 rounded-xl text-xs font-bold">{saving ? <MoneySackLoader variant="tiny" label="Saving" /> : 'Add expense'}</button>
        </form>

        <div className="space-y-3"><div className="flex items-center justify-between"><h2 className="font-extrabold">Trip expenses</h2><span className="text-xs text-slate-500">{expenses.length} records</span></div>{expenses.length === 0 ? <div className="glass-card p-8 text-center text-sm text-slate-500">No shared expenses yet.</div> : expenses.map((item) => <article key={item.id} className="glass-card p-4 flex items-start justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-slate-800">{item.title}</h3><span className="text-[10px] rounded-full bg-violet-500/10 px-2 py-0.5 font-bold text-violet-700">Trip</span></div><p className="text-xs text-slate-500 mt-1">{item.category} · {item.date} · {item.location || detail.location}</p><p className="text-xs text-slate-500 mt-1">Paid by {item.paid_by_name}</p></div><div className="flex items-center gap-2 shrink-0"><span className="font-black text-slate-800">{formatCurrency(item.amount)}</span>{(item.created_by_user_id === user?.id || detail.owner_user_id === user?.id) && <button onClick={() => deleteTripExpense(item)} aria-label="Delete trip expense" className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="w-4 h-4"/></button>}</div></article>)}</div>
      </section>
    </>}
  </div>;
}
