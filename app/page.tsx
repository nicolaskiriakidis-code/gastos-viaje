'use client';

import { useEffect, useMemo, useState } from 'react';
import { Download, Plus, Plane, Trash2, WalletCards } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Expense, Trip, Category, PaymentMethod } from '@/lib/types';
import { loadTrips, saveTrips, uid } from '@/lib/storage';

const categories: Category[] = ['Hotel', 'Transporte', 'Comida', 'Compras', 'Entretenimiento', 'Varios'];
const payments: PaymentMethod[] = ['Tarjeta', 'Efectivo'];
const currencies = ['USD', 'EUR', 'UYU', 'BRL', 'ARS', 'CLP', 'GBP'];

const categoryEmoji: Record<Category, string> = {
  Hotel: '🏨', Transporte: '🚕', Comida: '🍽️', Compras: '🛍️', Entretenimiento: '🎭', Varios: '📦'
};

function money(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value || 0);
}

function today() { return new Date().toISOString().slice(0, 10); }

export default function Home() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [tripName, setTripName] = useState('');
  const [budgetUsd, setBudgetUsd] = useState('');
  const [expense, setExpense] = useState({
    date: today(), merchant: '', concept: '', country: '', category: 'Comida' as Category,
    currency: 'USD', amount: '', usdRate: '1', paymentMethod: 'Tarjeta' as PaymentMethod, receiptImage: ''
  });

  useEffect(() => {
    const stored = loadTrips();
    setTrips(stored);
    if (stored[0]) setActiveTripId(stored[0].id);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => null);
  }, []);

  useEffect(() => { saveTrips(trips); }, [trips]);

  const activeTrip = trips.find(t => t.id === activeTripId) || null;

  const totals = useMemo(() => {
    const expenses = activeTrip?.expenses || [];
    const total = expenses.reduce((sum, e) => sum + e.amount * e.usdRate, 0);
    const byCategory = categories.map(c => ({ name: c, total: expenses.filter(e => e.category === c).reduce((s, e) => s + e.amount * e.usdRate, 0) }));
    const byCountry = Array.from(new Set(expenses.map(e => e.country).filter(Boolean))).map(c => ({ name: c, total: expenses.filter(e => e.country === c).reduce((s, e) => s + e.amount * e.usdRate, 0) }));
    const byPayment = payments.map(p => ({ name: p, total: expenses.filter(e => e.paymentMethod === p).reduce((s, e) => s + e.amount * e.usdRate, 0) }));
    return { total, byCategory, byCountry, byPayment };
  }, [activeTrip]);

  function createTrip() {
    if (!tripName.trim()) return;
    const trip: Trip = { id: uid('trip'), name: tripName.trim(), budgetUsd: Number(budgetUsd) || undefined, expenses: [], createdAt: new Date().toISOString() };
    setTrips([trip, ...trips]);
    setActiveTripId(trip.id);
    setTripName('');
    setBudgetUsd('');
  }

  function deleteTrip(id: string) {
    const next = trips.filter(t => t.id !== id);
    setTrips(next);
    setActiveTripId(next[0]?.id || null);
  }

  function addExpense() {
    if (!activeTrip || !expense.merchant.trim() || !expense.country.trim() || !expense.amount) return;
    const newExpense: Expense = {
      id: uid('expense'),
      date: expense.date,
      merchant: expense.merchant.trim(),
      concept: expense.concept.trim(),
      country: expense.country.trim(),
      category: expense.category,
      currency: expense.currency,
      amount: Number(expense.amount),
      usdRate: Number(expense.usdRate) || 1,
      paymentMethod: expense.paymentMethod,
      receiptImage: expense.receiptImage || undefined
    };
    setTrips(trips.map(t => t.id === activeTrip.id ? { ...t, expenses: [newExpense, ...t.expenses] } : t));
    setExpense({ ...expense, merchant: '', concept: '', amount: '', receiptImage: '' });
  }

  function deleteExpense(expenseId: string) {
    if (!activeTrip) return;
    setTrips(trips.map(t => t.id === activeTrip.id ? { ...t, expenses: t.expenses.filter(e => e.id !== expenseId) } : t));
  }

  function exportExcel() {
    if (!activeTrip) return;
    const resumen = [
      ['Viaje', activeTrip.name], ['Total USD', totals.total], ['Presupuesto USD', activeTrip.budgetUsd || ''], [],
      ['Categoria', 'USD'], ...totals.byCategory.map(r => [r.name, r.total]), [],
      ['Pais', 'USD'], ...totals.byCountry.map(r => [r.name, r.total]), [],
      ['Metodo de pago', 'USD'], ...totals.byPayment.map(r => [r.name, r.total])
    ];
    const detalle = activeTrip.expenses.map(e => ({ Fecha: e.date, Comercio: e.merchant, Concepto: e.concept || '', Pais: e.country, Categoria: e.category, Moneda: e.currency, Importe: e.amount, CambioUSD: e.usdRate, TotalUSD: e.amount * e.usdRate, Pago: e.paymentMethod, Foto: e.receiptImage ? 'Si' : 'No' }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(resumen), 'Resumen');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(detalle), 'Detalle');
    XLSX.writeFile(wb, `${activeTrip.name.replace(/\s+/g, '-')}-travel-wallet.xlsx`);
  }

  function onReceipt(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setExpense(prev => ({ ...prev, receiptImage: String(reader.result) }));
    reader.readAsDataURL(file);
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl p-4 pb-24 md:p-8">
      <header className="mb-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">Travel Wallet</p>
          <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Gastos de viaje</h1>
        </div>
        <div className="rounded-3xl bg-slate-900 p-4 text-white shadow-soft"><Plane /></div>
      </header>

      <section className="grid gap-4 md:grid-cols-[360px_1fr]">
        <aside className="space-y-4">
          <div className="rounded-3xl bg-white p-5 shadow-soft">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold"><Plus size={20}/>Nuevo viaje</h2>
            <input className="mb-3 w-full rounded-2xl border p-3" placeholder="Ej: España y Portugal 2026" value={tripName} onChange={e => setTripName(e.target.value)} />
            <input className="mb-3 w-full rounded-2xl border p-3" placeholder="Presupuesto USD opcional" inputMode="decimal" value={budgetUsd} onChange={e => setBudgetUsd(e.target.value)} />
            <button onClick={createTrip} className="w-full rounded-2xl bg-slate-900 p-3 font-bold text-white">Crear viaje</button>
          </div>

          <div className="space-y-3">
            {trips.map(trip => {
              const total = trip.expenses.reduce((s, e) => s + e.amount * e.usdRate, 0);
              return <button key={trip.id} onClick={() => setActiveTripId(trip.id)} className={`w-full rounded-3xl p-4 text-left shadow-soft ${activeTripId === trip.id ? 'bg-slate-900 text-white' : 'bg-white'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div><p className="font-bold">{trip.name}</p><p className="text-sm opacity-70">{trip.expenses.length} gastos</p></div>
                  <p className="font-bold">{money(total)}</p>
                </div>
              </button>;
            })}
          </div>
        </aside>

        <section className="space-y-4">
          {!activeTrip ? <div className="rounded-3xl bg-white p-8 text-center shadow-soft">Creá tu primer viaje para empezar.</div> : <>
            <div className="rounded-3xl bg-white p-5 shadow-soft">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold">{activeTrip.name}</h2>
                  <p className="text-slate-500">Resumen del viaje</p>
                </div>
                <button onClick={() => deleteTrip(activeTrip.id)} className="rounded-2xl border p-3 text-red-600"><Trash2 size={18}/></button>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-3xl bg-sky-50 p-4"><p className="text-sm text-slate-500">Total gastado</p><p className="text-3xl font-black">{money(totals.total)}</p></div>
                <div className="rounded-3xl bg-slate-50 p-4"><p className="text-sm text-slate-500">Presupuesto</p><p className="text-3xl font-black">{activeTrip.budgetUsd ? money(activeTrip.budgetUsd) : '-'}</p></div>
                <div className="rounded-3xl bg-slate-50 p-4"><p className="text-sm text-slate-500">Gastos</p><p className="text-3xl font-black">{activeTrip.expenses.length}</p></div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-5 shadow-soft">
              <h3 className="mb-4 flex items-center gap-2 text-xl font-bold"><WalletCards size={20}/>Cargar gasto</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input type="date" className="rounded-2xl border p-3" value={expense.date} onChange={e => setExpense({...expense, date: e.target.value})} />
                <input className="rounded-2xl border p-3" placeholder="Nombre del comercio" value={expense.merchant} onChange={e => setExpense({...expense, merchant: e.target.value})} />
                <input className="rounded-2xl border p-3" placeholder="Concepto / observaciones opcional" value={expense.concept} onChange={e => setExpense({...expense, concept: e.target.value})} />
                <input className="rounded-2xl border p-3" placeholder="País donde se realizó el gasto" value={expense.country} onChange={e => setExpense({...expense, country: e.target.value})} />
                <select className="rounded-2xl border p-3" value={expense.category} onChange={e => setExpense({...expense, category: e.target.value as Category})}>{categories.map(c => <option key={c}>{c}</option>)}</select>
                <select className="rounded-2xl border p-3" value={expense.paymentMethod} onChange={e => setExpense({...expense, paymentMethod: e.target.value as PaymentMethod})}>{payments.map(p => <option key={p}>{p}</option>)}</select>
                <select className="rounded-2xl border p-3" value={expense.currency} onChange={e => setExpense({...expense, currency: e.target.value, usdRate: e.target.value === 'USD' ? '1' : expense.usdRate})}>{currencies.map(c => <option key={c}>{c}</option>)}</select>
                <input className="rounded-2xl border p-3" placeholder="Importe" inputMode="decimal" value={expense.amount} onChange={e => setExpense({...expense, amount: e.target.value})} />
                <input className="rounded-2xl border p-3" placeholder="Cotización a USD" inputMode="decimal" value={expense.usdRate} onChange={e => setExpense({...expense, usdRate: e.target.value})} />
                <label className="rounded-2xl border p-3 text-slate-500">Foto ticket opcional<input type="file" accept="image/*" className="mt-2 block w-full text-sm" onChange={e => onReceipt(e.target.files?.[0])}/></label>
              </div>
              <button onClick={addExpense} className="mt-4 w-full rounded-2xl bg-sky-600 p-4 font-black text-white">Guardar gasto</button>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <Summary title="Por categoría" rows={totals.byCategory.map(r => ({...r, name: `${categoryEmoji[r.name as Category]} ${r.name}`}))}/>
              <Summary title="Por país" rows={totals.byCountry}/>
              <Summary title="Por método" rows={totals.byPayment}/>
            </div>

            <div className="rounded-3xl bg-white p-5 shadow-soft">
              <div className="mb-4 flex items-center justify-between gap-4">
                <h3 className="text-xl font-bold">Detalle de gastos</h3>
                <button onClick={exportExcel} className="flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 font-bold text-white"><Download size={18}/>Excel</button>
              </div>
              <div className="space-y-3">
                {activeTrip.expenses.length === 0 && <p className="text-slate-500">Todavía no hay gastos cargados.</p>}
                {activeTrip.expenses.map(e => <div key={e.id} className="rounded-3xl border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-black">{e.merchant}</p><p className="text-sm text-slate-500">{e.date} · {e.country} · {categoryEmoji[e.category]} {e.category} · {e.paymentMethod}</p>{e.concept && <p className="mt-1 text-sm">{e.concept}</p>}</div>
                    <div className="text-right"><p className="font-black">{money(e.amount * e.usdRate)}</p><p className="text-sm text-slate-500">{e.currency} {e.amount}</p></div>
                  </div>
                  <div className="mt-3 flex items-center justify-between"><span className="text-sm text-slate-500">{e.receiptImage ? '📷 Con ticket' : 'Sin ticket'}</span><button onClick={() => deleteExpense(e.id)} className="text-red-600">Eliminar</button></div>
                </div>)}
              </div>
            </div>
          </>}
        </section>
      </section>
    </main>
  );
}

function Summary({ title, rows }: { title: string; rows: { name: string; total: number }[] }) {
  const filtered = rows.filter(r => r.total > 0);
  return <div className="rounded-3xl bg-white p-5 shadow-soft"><h3 className="mb-3 font-bold">{title}</h3>{filtered.length === 0 ? <p className="text-sm text-slate-500">Sin datos</p> : <div className="space-y-2">{filtered.map(r => <div key={r.name} className="flex justify-between gap-3 text-sm"><span>{r.name}</span><b>{money(r.total)}</b></div>)}</div>}</div>;
}
