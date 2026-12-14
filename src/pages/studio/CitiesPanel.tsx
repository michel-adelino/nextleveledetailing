import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Area } from '../../types'

const EMPTY = {
  name: '',
  slug: '',
  headline: '',
  body: '',
  local: '',
  zipCodes: '',
  neighborhoods: '',
  landmarks: '',
  faqQ: '',
  faqA: '',
}

function lines(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function CitiesPanel({ areas, onChange }: { areas: Area[]; onChange: (next: Area[]) => void }) {
  const [form, setForm] = useState(EMPTY)
  const [note, setNote] = useState('')

  function addCity() {
    const name = form.name.trim()
    const slug = (form.slug || name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    if (!name || !slug) {
      setNote('A city needs a name.')
      return
    }
    const local = form.local.trim()
    const body = form.body.trim()
    const area: Area = {
      slug,
      name,
      headline: form.headline.trim() || name,
      body,
      local,
      zipCodes: lines(form.zipCodes),
      neighborhoods: lines(form.neighborhoods),
      landmarks: lines(form.landmarks),
      localNotes: local,
      uniqueIntro: body || form.headline.trim() || name,
      faqs:
        form.faqQ.trim() && form.faqA.trim()
          ? [{ q: form.faqQ.trim(), a: form.faqA.trim() }]
          : [{ q: `What should we know before a visit in ${name}?`, a: local || 'Tell us about parking and gate access when you book.' }],
      active: true,
    }
    onChange([...areas.filter((item) => item.slug !== slug), area])
    setForm(EMPTY)
    setNote(`${name} is live at /areas/${slug}.`)
  }

  return (
    <section className="studio-block">
      <h2>Cities</h2>
      <ul className="link-list">
        {areas.map((area) => (
          <li key={area.slug}>
            <label className="check">
              <input
                type="checkbox"
                checked={area.active !== false}
                onChange={(event) =>
                  onChange(areas.map((item) => (item.slug === area.slug ? { ...item, active: event.target.checked } : item)))
                }
              />
              <span>
                {area.active === false ? `${area.name} (hidden)` : area.name}{' '}
                <Link to={`/areas/${area.slug}`}>/areas/{area.slug}</Link>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <h3 className="subhead">Add city</h3>
      <label className="field">
        <span>Name</span>
        <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      </label>
      <label className="field">
        <span>Slug</span>
        <input value={form.slug} placeholder="malibu" onChange={(event) => setForm({ ...form, slug: event.target.value })} />
      </label>
      <label className="field">
        <span>Headline</span>
        <input value={form.headline} onChange={(event) => setForm({ ...form, headline: event.target.value })} />
      </label>
      <label className="field">
        <span>Unique intro</span>
        <textarea value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} />
      </label>
      <label className="field">
        <span>Local notes</span>
        <textarea value={form.local} onChange={(event) => setForm({ ...form, local: event.target.value })} />
      </label>
      <label className="field">
        <span>ZIP codes, comma separated</span>
        <input value={form.zipCodes} onChange={(event) => setForm({ ...form, zipCodes: event.target.value })} />
      </label>
      <label className="field">
        <span>Neighborhoods, comma separated</span>
        <input value={form.neighborhoods} onChange={(event) => setForm({ ...form, neighborhoods: event.target.value })} />
      </label>
      <label className="field">
        <span>Landmarks, comma separated</span>
        <input value={form.landmarks} onChange={(event) => setForm({ ...form, landmarks: event.target.value })} />
      </label>
      <label className="field">
        <span>Local question</span>
        <input value={form.faqQ} onChange={(event) => setForm({ ...form, faqQ: event.target.value })} />
      </label>
      <label className="field">
        <span>Local answer</span>
        <textarea value={form.faqA} onChange={(event) => setForm({ ...form, faqA: event.target.value })} />
      </label>
      {note && <p className="fine">{note}</p>}
      <button type="button" className="btn btn-gold" onClick={addCity}>
        Add city
      </button>
    </section>
  )
}
