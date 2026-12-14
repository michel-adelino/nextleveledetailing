import { formatClockTime, formatMoney } from '../../lib/format'
import { formatSlot } from '../../lib/slots'
import { useStore } from '../../state/store'

export function JobsPanel() {
  const { bookings, catalog, finishJob, sendReview } = useStore()
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const jobs = bookings
    .filter((booking) => booking.status === 'confirmed' && Date.parse(booking.start) >= start.getTime())
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))

  return (
    <section className="studio-block">
      <h2>Jobs</h2>
      <p className="fine">Today and upcoming confirmed visits. Demo: simulated SMS and email.</p>
      {jobs.length === 0 && <p>No confirmed jobs from today forward.</p>}
      {jobs.map((job) => (
        <article className="stack" key={job.id}>
          <h3>{job.name || 'Guest'}</h3>
          <p>
            {formatSlot(job.slotId)} · {job.city || job.citySlug || 'City not set'}
          </p>
          <p className="money">{formatMoney(job.total)}</p>
          {!job.finishedAt ? (
            <button type="button" className="btn btn-gold" onClick={() => finishJob(job.id)}>
              Job finished — keys returned
            </button>
          ) : (
            <>
              <p>
                Review request scheduled for {job.reviewScheduledAt ? formatClockTime(job.reviewScheduledAt) : 'later'}{' '}
                (SMS + email)
              </p>
              <article className="letter">
                <p>{catalog.settings.reviewMessage}</p>
                <p>
                  <a href={catalog.settings.googleReviewUrl}>{catalog.settings.googleReviewUrl}</a>
                </p>
              </article>
              {job.reviewSentAt ? (
                <p className="fine">Sent. Demo: simulated.</p>
              ) : (
                <button type="button" className="btn btn-line" onClick={() => sendReview(job.id)}>
                  Send now
                </button>
              )}
            </>
          )}
        </article>
      ))}
    </section>
  )
}
