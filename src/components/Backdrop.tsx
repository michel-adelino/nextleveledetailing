
type Net = { saveData?: boolean; effectiveType?: string }

function fastConnection(): boolean {
  const connection = (navigator as Navigator & { connection?: Net }).connection
  if (!connection) return true
  if (connection.saveData) return false
  return connection.effectiveType !== 'slow-2g' && connection.effectiveType !== '2g' && connection.effectiveType !== '3g'
}

export function Backdrop({ poster, video }: { poster: string; video?: string }) {
  const play = Boolean(video) && fastConnection()

  return (
    <div className="stage-media" aria-hidden="true">
      <img src={poster} alt="" width={1600} height={900} />
      {play && video ? (
        <video src={video} poster={poster} muted autoPlay loop playsInline preload="metadata" />
      ) : null}
    </div>
  )
}
