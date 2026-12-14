import { useStore } from '../../state/store'

export function ReviewPanel() {
  const { catalog, patchCatalog } = useStore()
  const settings = catalog.settings

  function patch(partial: Partial<typeof settings>) {
    patchCatalog((current) => ({ ...current, settings: { ...current.settings, ...partial } }))
  }

  return (
    <section className="studio-block">
      <h2>Review settings</h2>
      <label className="field">
        <span>Delay after keys are returned ({settings.reviewDelayMinutes} min)</span>
        <input
          className="nums"
          type="range"
          min={0}
          max={30}
          value={settings.reviewDelayMinutes}
          onChange={(event) => patch({ reviewDelayMinutes: Number(event.target.value) })}
        />
        <span className="fine">0 to 30 minutes. The request is scheduled, not sent at the curb.</span>
      </label>
      <label className="field">
        <span>Google review link</span>
        <input value={settings.googleReviewUrl} onChange={(event) => patch({ googleReviewUrl: event.target.value })} />
      </label>
      <label className="field">
        <span>Message</span>
        <textarea value={settings.reviewMessage} onChange={(event) => patch({ reviewMessage: event.target.value })} />
        <span className="fine">Same text for every customer. No incentive.</span>
      </label>
      <p className="fine">Yelp prohibits businesses from asking for reviews, so Yelp is shown only as a “find us on” link.</p>
    </section>
  )
}
