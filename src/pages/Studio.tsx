import { useState } from 'react'
import { usePage } from '../components/Meta'
import { useStore } from '../state/store'
import { CitiesPanel } from './studio/CitiesPanel'
import { CustomersPanel } from './studio/CustomersPanel'
import { JobsPanel } from './studio/JobsPanel'
import { ReportsPanel } from './studio/ReportsPanel'
import { ReviewPanel } from './studio/ReviewPanel'
import { RigsPanel } from './studio/RigsPanel'
import { SchedulePanel } from './studio/SchedulePanel'
import { VEHICLES } from '../types'
import type { Catalog, CatalogItem, Coupon } from '../types'

export function Studio() {
  const { catalog, patchCatalog, resetDemoData, scheduling, setScheduling, rigs, setRigs } = useStore()
  const [draft, setDraft] = useState<Catalog>(catalog)
  const [note, setNote] = useState('')
  usePage('Owner studio', 'Edit the menu, prices, coupons, and media without touching code.')

  const patchSettings = (patch: Partial<Catalog['settings']>) =>
    setDraft((current) => ({ ...current, settings: { ...current.settings, ...patch } }))

  const patchItem = (kind: 'packages' | 'singles', id: string, patch: Partial<CatalogItem>) =>
    setDraft((current) => ({
      ...current,
      [kind]: current[kind].map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }))

  function save() {
    const packages = draft.packages.map(cleanItem)
    const singles = draft.singles.map(cleanItem)
    const coupons = draft.coupons.map((coupon) => ({
      ...coupon,
      code: coupon.code.trim().toUpperCase(),
      label: coupon.label.trim(),
    }))
    const faqs = draft.faqs.map((faq) => ({ q: faq.q.trim(), a: faq.a.trim() })).filter((faq) => faq.q && faq.a)
    const reviews = draft.reviews
      .map((review) => ({ ...review, name: review.name.trim(), area: review.area.trim(), text: review.text.trim() }))
      .filter((review) => review.text)
    patchCatalog((current) => ({
      ...current,
      settings: {
        ...current.settings,
        phone: draft.settings.phone,
        phoneDisplay: draft.settings.phoneDisplay,
        email: draft.settings.email,
        heroVideo: draft.settings.heroVideo,
        polishVideo: draft.settings.polishVideo,
        afterVideo: draft.settings.afterVideo,
        clubMonthly: draft.settings.clubMonthly,
        clubHeadline: draft.settings.clubHeadline,
        clubBody: draft.settings.clubBody,
        referralCode: draft.settings.referralCode,
        referralOff: draft.settings.referralOff,
      },
      packages,
      singles,
      coupons,
      faqs,
      reviews,
      socials: draft.socials,
      areas: current.areas,
    }))
    setDraft((current) => ({ ...current, packages, singles, coupons, faqs, reviews }))
    setNote('Saved in this browser. The public pages use it now.')
  }

  return (
    <div className="wrap page-pad studio">
      <p className="kicker">Owner studio</p>
      <h1>Menu, prices, and media.</h1>
      <p>Changes stay in this browser until a live control panel is connected. Nothing here requires code.</p>

      <section className="studio-block">
        <h2>How to compress a clip and swap it</h2>
        <ol className="steps">
          <li>Trim to the shortest loop that shows the work. Backgrounds: 6–12 seconds. Service previews: 10–20 seconds. Audio is not needed.</li>
          <li>Scale to 1280×720. Do not upload 4K.</li>
          <li>Export an MP4 (H.264, about 2 Mbps for backgrounds and 1.5 Mbps for previews) and a WebM (VP9) at a similar size. Use +faststart so playback can begin immediately.</li>
          <li>Save a sharp frame as a WebP or AVIF poster, same dimensions, under about 150 KB.</li>
          <li>Paste the video URL and poster URL into the fields below and save. Leave video blank and the site keeps the still.</li>
          <li>Service previews load only when that item is opened. Background video plays only on a fast connection. Weak cellular keeps the poster.</li>
        </ol>
        <pre className="code">{`ffmpeg -i clip.mov -vf scale=1280:-2 -c:v libx264 -b:v 1800k -an -movflags +faststart preview.mp4
ffmpeg -i clip.mov -vf scale=1280:-2 -c:v libvpx-vp9 -b:v 1400k -an preview.webm`}</pre>
      </section>

      <section className="studio-block">
        <h2>Contact and background video</h2>
        <label className="field">
          <span>Phone digits</span>
          <input value={draft.settings.phone} onChange={(event) => patchSettings({ phone: event.target.value })} />
        </label>
        <label className="field">
          <span>Phone display</span>
          <input
            value={draft.settings.phoneDisplay}
            onChange={(event) => patchSettings({ phoneDisplay: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Email</span>
          <input value={draft.settings.email} onChange={(event) => patchSettings({ email: event.target.value })} />
        </label>
        <label className="field">
          <span>Hero video URL</span>
          <input
            value={draft.settings.heroVideo}
            onChange={(event) => patchSettings({ heroVideo: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Polish video URL</span>
          <input
            value={draft.settings.polishVideo}
            onChange={(event) => patchSettings({ polishVideo: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Before / after video URL</span>
          <input
            value={draft.settings.afterVideo}
            onChange={(event) => patchSettings({ afterVideo: event.target.value })}
          />
        </label>
      </section>

      <section className="studio-block">
        <h2>Club and referral</h2>
        <label className="field">
          <span>Club headline</span>
          <input
            value={draft.settings.clubHeadline}
            onChange={(event) => patchSettings({ clubHeadline: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Club details</span>
          <textarea
            value={draft.settings.clubBody}
            onChange={(event) => patchSettings({ clubBody: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Monthly price</span>
          <input
            type="number"
            min={0}
            value={draft.settings.clubMonthly}
            onChange={(event) => patchSettings({ clubMonthly: Number(event.target.value) })}
          />
        </label>
        <label className="field">
          <span>Referral code</span>
          <input
            value={draft.settings.referralCode}
            onChange={(event) => patchSettings({ referralCode: event.target.value.toUpperCase() })}
          />
        </label>
        <label className="field">
          <span>Referral discount</span>
          <input
            type="number"
            min={0}
            value={draft.settings.referralOff}
            onChange={(event) => patchSettings({ referralOff: Number(event.target.value) })}
          />
        </label>
      </section>

      <section className="studio-block">
        <h2>Social links</h2>
        {draft.socials.map((social, index) => (
          <label className="field" key={social.id}>
            <span>
              {social.short} · {social.label}
            </span>
            <input
              value={social.href}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  socials: current.socials.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, href: event.target.value } : item,
                  ),
                }))
              }
            />
          </label>
        ))}
      </section>

      <section className="studio-block">
        <h2>Packages</h2>
        {draft.packages.map((item) => (
          <ItemFields key={item.id} item={item} onChange={(patch) => patchItem('packages', item.id, patch)} />
        ))}
      </section>
      <section className="studio-block">
        <h2>Single services</h2>
        {draft.singles.map((item) => (
          <ItemFields key={item.id} item={item} onChange={(patch) => patchItem('singles', item.id, patch)} />
        ))}
      </section>

      <section className="studio-block">
        <h2>Coupons</h2>
        {draft.coupons.map((coupon, index) => (
          <CouponFields
            key={`${coupon.code}-${index}`}
            coupon={coupon}
            onChange={(patch) =>
              setDraft((current) => ({
                ...current,
                coupons: current.coupons.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
              }))
            }
            onRemove={() =>
              setDraft((current) => ({ ...current, coupons: current.coupons.filter((_, itemIndex) => itemIndex !== index) }))
            }
          />
        ))}
        <button
          type="button"
          className="btn btn-line"
          onClick={() =>
            setDraft((current) => ({
              ...current,
              coupons: [...current.coupons, { code: 'NEW', label: 'New coupon', percent: 10 }],
            }))
          }
        >
          Add coupon
        </button>
      </section>

      <section className="studio-block">
        <h2>Questions</h2>
        {draft.faqs.map((faq, index) => (
          <div key={index} className="stack">
            <label className="field">
              <span>Question</span>
              <input
                value={faq.q}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    faqs: current.faqs.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, q: event.target.value } : item,
                    ),
                  }))
                }
              />
            </label>
            <label className="field">
              <span>Answer</span>
              <textarea
                value={faq.a}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    faqs: current.faqs.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, a: event.target.value } : item,
                    ),
                  }))
                }
              />
            </label>
          </div>
        ))}
      </section>

      <section className="studio-block">
        <h2>Reviews</h2>
        {draft.reviews.map((review, index) => (
          <div key={index} className="stack">
            <label className="field">
              <span>Name</span>
              <input
                value={review.name}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    reviews: current.reviews.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, name: event.target.value } : item,
                    ),
                  }))
                }
              />
            </label>
            <label className="field">
              <span>Area</span>
              <input
                value={review.area}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    reviews: current.reviews.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, area: event.target.value } : item,
                    ),
                  }))
                }
              />
            </label>
            <label className="field">
              <span>Quote</span>
              <textarea
                value={review.text}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    reviews: current.reviews.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, text: event.target.value } : item,
                    ),
                  }))
                }
              />
            </label>
          </div>
        ))}
      </section>

      <RigsPanel rigs={rigs} onChange={setRigs} />
      <SchedulePanel scheduling={scheduling} onChange={setScheduling} />
      <CitiesPanel areas={catalog.areas} onChange={(areas) => patchCatalog((current) => ({ ...current, areas }))} />
      <JobsPanel />
      <ReviewPanel />
      <CustomersPanel />
      <ReportsPanel />

      {note && <p className="fine">{note}</p>}
      <div className="savebar">
        <button type="button" className="btn btn-gold" onClick={save}>
          Save menu
        </button>
        <button
          type="button"
          className="btn btn-line"
          onClick={() => {
            const fresh = resetDemoData()
            setDraft(fresh.catalog)
            setNote('Demo data restored.')
          }}
        >
          Reset demo data
        </button>
      </div>
    </div>
  )
}

function cleanItem(item: CatalogItem): CatalogItem {
  return {
    ...item,
    title: item.title.trim(),
    short: item.short.trim(),
    description: item.description.trim(),
    checklist: item.checklist.map((line) => line.trim()).filter(Boolean),
    caution: item.caution?.trim() || undefined,
    poster: item.poster.trim(),
    videoUrl: item.videoUrl.trim(),
    durationMin: item.runtimeMinutes.coupe,
    active: item.active !== false,
  }
}

function ItemFields({ item, onChange }: { item: CatalogItem; onChange: (patch: Partial<CatalogItem>) => void }) {
  return (
    <fieldset className="stack">
      <legend>{item.title}</legend>
      <label className="field">
        <span>Title</span>
        <input value={item.title} onChange={(event) => onChange({ title: event.target.value })} />
      </label>
      <label className="field">
        <span>Short line</span>
        <input value={item.short} onChange={(event) => onChange({ short: event.target.value })} />
      </label>
      <label className="field">
        <span>Description</span>
        <textarea value={item.description} onChange={(event) => onChange({ description: event.target.value })} />
      </label>
      <label className="field">
        <span>Checklist, one line each</span>
        <textarea
          value={item.checklist.join('\n')}
          onChange={(event) => onChange({ checklist: event.target.value.split('\n') })}
        />
      </label>
      <label className="field">
        <span>Caution</span>
        <textarea value={item.caution ?? ''} onChange={(event) => onChange({ caution: event.target.value })} />
      </label>
      <div className="coupon-row">
        {VEHICLES.map((vehicle) => (
          <label className="field" key={vehicle.id}>
            <span>{vehicle.label} price</span>
            <input
              className="money"
              type="number"
              min={0}
              value={item.prices[vehicle.id]}
              onChange={(event) =>
                onChange({ prices: { ...item.prices, [vehicle.id]: Number(event.target.value) } })
              }
            />
          </label>
        ))}
      </div>
      <div className="coupon-row">
        {VEHICLES.map((vehicle) => (
          <label className="field" key={`${vehicle.id}-runtime`}>
            <span>{vehicle.label} minutes</span>
            <input
              className="nums"
              type="number"
              min={15}
              value={item.runtimeMinutes[vehicle.id]}
              onChange={(event) =>
                onChange({
                  runtimeMinutes: { ...item.runtimeMinutes, [vehicle.id]: Number(event.target.value) },
                })
              }
            />
          </label>
        ))}
      </div>
      <label className="field">
        <span>Installments (blank for none)</span>
        <input
          type="number"
          min={2}
          value={item.installments ?? ''}
          onChange={(event) =>
            onChange({ installments: event.target.value ? Number(event.target.value) : undefined })
          }
        />
      </label>
      <label className="field">
        <span>Poster URL</span>
        <input value={item.poster} onChange={(event) => onChange({ poster: event.target.value })} />
      </label>
      <label className="field">
        <span>Video URL</span>
        <input value={item.videoUrl} onChange={(event) => onChange({ videoUrl: event.target.value })} />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={item.active !== false}
          onChange={(event) => onChange({ active: event.target.checked })}
        />
        <span>Active on the public menu and in booking</span>
      </label>
    </fieldset>
  )
}

function CouponFields({
  coupon,
  onChange,
  onRemove,
}: {
  coupon: Coupon
  onChange: (patch: Partial<Coupon>) => void
  onRemove: () => void
}) {
  const mode = coupon.percent ? 'percent' : 'amount'
  return (
    <div className="stack">
      <label className="field">
        <span>Code</span>
        <input value={coupon.code} onChange={(event) => onChange({ code: event.target.value.toUpperCase() })} />
      </label>
      <label className="field">
        <span>Label</span>
        <input value={coupon.label} onChange={(event) => onChange({ label: event.target.value })} />
      </label>
      <label className="field">
        <span>Type</span>
        <select
          value={mode}
          onChange={(event) =>
            event.target.value === 'percent'
              ? onChange({ percent: coupon.percent || 10, amount: undefined })
              : onChange({ amount: coupon.amount || 25, percent: undefined })
          }
        >
          <option value="percent">Percent</option>
          <option value="amount">Dollars off</option>
        </select>
      </label>
      <label className="field">
        <span>{mode === 'percent' ? 'Percent' : 'Dollars'}</span>
        <input
          type="number"
          min={0}
          value={mode === 'percent' ? (coupon.percent ?? 0) : (coupon.amount ?? 0)}
          onChange={(event) =>
            mode === 'percent'
              ? onChange({ percent: Number(event.target.value), amount: undefined })
              : onChange({ amount: Number(event.target.value), percent: undefined })
          }
        />
      </label>
      <button type="button" className="text-btn" onClick={onRemove}>
        Remove coupon
      </button>
    </div>
  )
}
