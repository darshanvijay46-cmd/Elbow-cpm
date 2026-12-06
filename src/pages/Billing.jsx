import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowUpRight, FileText, Plus, ReceiptIndianRupee } from 'lucide-react'
import { useCPM } from '../lib/store'
import { Button, Card, Rise, Stagger } from '../components/ui'

const money = (amount) => `₹${(Number(amount) || 0).toLocaleString('en-IN')}`

export default function Billing() {
  const location = useLocation()
  const therapistView = location.pathname.startsWith('/therapist')
  const { patients, selected, createPatientBill } = useCPM()
  const [patientId, setPatientId] = useState(selected?.id || patients[0]?.id || '')
  const [title, setTitle] = useState('Therapy session')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [message, setMessage] = useState('')
  const patient = therapistView ? (patients.find((item) => item.id === patientId) || patients[0]) : selected
  const fees = patient?.fees || { total: 0, paid: 0, payments: [], invoices: [] }
  const balance = Math.max(0, (Number(fees.total) || 0) - (Number(fees.paid) || 0))

  const submitBill = (event) => {
    event.preventDefault()
    if (createPatientBill(patient.id, { title, amount, dueDate })) {
      setAmount('')
      setMessage('Bill added to the patient ledger.')
      window.setTimeout(() => setMessage(''), 3000)
    }
  }

  const invoices = fees.invoices || []
  const payments = fees.payments || []
  const activity = [
    ...invoices.map((bill) => ({ ...bill, kind: 'Bill', date: bill.createdAt, signedAmount: bill.amount })),
    ...payments.map((payment) => ({ ...payment, title: `${payment.method || 'Payment'} payment`, kind: 'Payment', date: payment.createdAt || payment.date, signedAmount: payment.amount }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  return (
    <div className="mx-auto max-w-[1200px]">
      <Stagger className="flex flex-wrap items-end justify-between gap-4">
        <Rise><div className="label">Account ledger</div><h1 className="mt-2 font-display text-4xl font-bold tracking-tight sm:text-5xl">Billing</h1><p className="mt-2 text-mute">Plans, bills, payments, and the balance in one place.</p></Rise>
        {therapistView && patients.length > 0 && <Rise><label className="label mb-2 block" htmlFor="billing-patient">Patient</label><select id="billing-patient" value={patientId} onChange={(event) => setPatientId(event.target.value)} className="h-11 min-w-56 rounded-xl border border-line bg-white px-3 text-sm font-semibold"><option value="" disabled>Select a patient</option>{patients.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Rise>}
      </Stagger>

      {!patient ? <Card className="mt-7 p-10 text-center text-mute">Add a patient to start a billing ledger.</Card> : <>
        <Stagger className="mt-7 grid gap-4 sm:grid-cols-3">
          {[
            ['Plan total', money(fees.total)],
            ['Paid', money(fees.paid)],
            ['Balance due', money(balance)]
          ].map(([label, value]) => <Rise key={label}><Card className="p-5"><div className="label">{label}</div><div className="mt-3 font-display text-3xl font-bold">{value}</div><div className="mt-2 text-xs text-mute">{patient.name} · {fees.plan || 'Therapy plan'}</div></Card></Rise>)}
        </Stagger>

        {therapistView && <Card className="mt-5 p-5 sm:p-6">
          <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-lime/30 text-ink"><Plus size={18}/></span><div><h2 className="font-display text-xl font-bold">Add a bill</h2><p className="text-sm text-mute">The bill is added to this patient’s balance and ledger.</p></div></div>
          <form onSubmit={submitBill} className="mt-5 grid gap-3 sm:grid-cols-[1fr_150px_180px_auto]">
            <label className="sr-only" htmlFor="bill-title">Bill description</label><input id="bill-title" required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Description" className="h-11 rounded-xl border border-line bg-white px-3 text-sm" />
            <label className="sr-only" htmlFor="bill-amount">Amount</label><input id="bill-amount" required min="1" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Amount (₹)" className="h-11 rounded-xl border border-line bg-white px-3 text-sm" />
            <label className="sr-only" htmlFor="bill-due">Due date</label><input id="bill-due" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="h-11 rounded-xl border border-line bg-white px-3 text-sm" />
            <Button type="submit" variant="dark" icon={Plus}>Add bill</Button>
          </form>
          {message && <p className="mt-3 text-sm font-semibold text-lime-dark" role="status">{message}</p>}
        </Card>}

        <Card className="mt-5 overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6"><div><div className="label">History</div><h2 className="mt-1 font-display text-xl font-bold">Bills and payments</h2></div><ReceiptIndianRupee size={20} className="text-mute"/></div>
          {activity.length ? <div className="divide-y divide-line">{activity.map((item) => <div key={`${item.kind}-${item.id}`} className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6"><span className={`grid h-10 w-10 place-items-center rounded-xl ${item.kind === 'Payment' ? 'bg-lime/20 text-lime-dark' : 'bg-blue-50 text-blue-700'}`}><FileText size={17}/></span><div className="min-w-0 flex-1"><div className="font-semibold">{item.title}</div><div className="text-xs text-mute">{item.kind} · {item.id} · {item.date ? new Date(item.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Date not recorded'}{item.dueDate ? ` · Due ${new Date(`${item.dueDate}T00:00:00`).toLocaleDateString('en-IN')}` : ''}</div></div><div className={`font-display text-lg font-bold ${item.kind === 'Payment' ? 'text-lime-dark' : ''}`}>{item.kind === 'Payment' ? '+' : ''}{money(item.signedAmount)}</div>{item.kind === 'Bill' && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">{item.status || 'Unpaid'}</span>}</div>)}</div> : <div className="p-10 text-center"><FileText size={24} className="mx-auto text-mute"/><p className="mt-3 font-semibold">No billing history yet</p><p className="mt-1 text-sm text-mute">New bills and recorded payments will show here.</p></div>}
        </Card>
        {!therapistView && <Link to="/patient/profile" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-mute hover:text-ink">View your care profile <ArrowUpRight size={15}/></Link>}
      </>}
    </div>
  )
}
