import { useState } from 'react'
import type { Customer } from '../../types'
import { useStore } from '../../state/store'

export function CustomersPanel() {
  const { customers, updateCustomer, anonymizeCustomer } = useStore()
  const [query, setQuery] = useState('')
  const [edit, setEdit] = useState<Customer | null>(null)
  const needle = query.trim().toLowerCase()
  const rows = customers.filter((customer) => {
    if (!needle) return true
    return [customer.name, customer.phone, customer.email, customer.referralCode, customer.referredBy]
      .join(' ')
      .toLowerCase()
      .includes(needle)
  })

  function download() {
    const blob = new Blob([JSON.stringify(customers, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'next-level-customers.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="studio-block">
      <h2>Customers</h2>
      <label className="field">
        <span>Search</span>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, phone, email, code" />
      </label>
      <button type="button" className="btn btn-line" onClick={download}>
        Export data
      </button>
      {rows.map((customer) => (
        <article className="stack" key={customer.id}>
          <p>{customer.anonymized ? 'Anonymized customer' : customer.name || 'Unnamed'}</p>
          <p className="fine">
            {customer.phone} · {customer.email}
          </p>
          <p className="fine">
            Code {customer.referralCode || '—'} · Referred by {customer.referredBy || '—'} · {customer.clubStatus}
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-line btn-sm" onClick={() => setEdit(customer)}>
              Edit
            </button>
            <button type="button" className="text-btn" onClick={() => anonymizeCustomer(customer.id)} disabled={customer.anonymized}>
              Delete / anonymize
            </button>
          </div>
        </article>
      ))}
      {edit && (
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault()
            updateCustomer(edit.id, edit)
            setEdit(null)
          }}
        >
          <h3>Edit {edit.anonymized ? 'customer' : edit.name}</h3>
          <label className="field">
            <span>Name</span>
            <input value={edit.name} onChange={(event) => setEdit({ ...edit, name: event.target.value })} />
          </label>
          <label className="field">
            <span>Phone</span>
            <input value={edit.phone} onChange={(event) => setEdit({ ...edit, phone: event.target.value })} />
          </label>
          <label className="field">
            <span>Email</span>
            <input value={edit.email} onChange={(event) => setEdit({ ...edit, email: event.target.value })} />
          </label>
          <label className="field">
            <span>Referral code</span>
            <input value={edit.referralCode} onChange={(event) => setEdit({ ...edit, referralCode: event.target.value })} />
          </label>
          <label className="field">
            <span>Referred by</span>
            <input value={edit.referredBy} onChange={(event) => setEdit({ ...edit, referredBy: event.target.value })} />
          </label>
          <label className="field">
            <span>Club status</span>
            <select
              value={edit.clubStatus}
              onChange={(event) => setEdit({ ...edit, clubStatus: event.target.value as Customer['clubStatus'] })}
            >
              <option value="none">None</option>
              <option value="gold_for_silver">Gold for Silver</option>
              <option value="subscriber">Subscriber</option>
            </select>
          </label>
          <button type="submit" className="btn btn-gold">
            Save customer
          </button>
        </form>
      )}
    </section>
  )
}
