import { useEffect, useRef, useState } from 'react'
import { playerUrl } from '../lib/playback'

function PlayerFrame({ source, title }) {
  const frame = useRef(null)
  const [showHelp, setShowHelp] = useState(false)

  useEffect(() => {
    if (new URL(source).origin !== 'https://bingeapi.st') return
    const timer = setTimeout(() => setShowHelp(true), 20000)
    function onMessage(event) {
      if (event.origin !== 'https://bingeapi.st' || event.source !== frame.current?.contentWindow ||
          event.data?.source !== 'bingeapi_player') return
      const { event: type } = event.data
      if (type === 'play' || type === 'time' || type === 'error') {
        clearTimeout(timer)
        setShowHelp(type === 'error')
      }
    }
    window.addEventListener('message', onMessage)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('message', onMessage)
    }
  }, [source])

  return (
    <>
      <iframe ref={frame} title={title} src={source}
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media" referrerPolicy="strict-origin" />
      {showHelp && <small role="status">No video? Press Play inside BingeAPI or switch to VidLink below.</small>}
    </>
  )
}

export default function Playback({ movie, playing, onPlay }) {
  const id = movie.movie_id ?? movie.id
  const tv = movie.media_type === 'tv'
  const [seasons, setSeasons] = useState()
  const [selected, setSelected] = useState(0)
  const [episode, setEpisode] = useState(1)
  const [retry, setRetry] = useState(0)
  const [provider, setProvider] = useState('binge')
  const [priority, setPriority] = useState('auto')

  useEffect(() => {
    if (!tv) return
    const controller = new AbortController()
    const { signal } = controller
    async function loadSeasons() {
      try {
        const response = await fetch('/api/series/' + id + '/seasons', { signal })
        if (!response.ok) throw new Error('Seasons unavailable')
        const rows = await response.json()
        if (!signal.aborted) setSeasons(rows)
      } catch {
        if (!signal.aborted) setSeasons(null)
      }
    }
    loadSeasons()
    return () => controller.abort()
  }, [tv, id, retry])

  const season = seasons?.[selected]
  const path = (tv ? 'tv/' : 'movie/') + id
  const binge = provider === 'binge'
  const source = playerUrl(movie, season, episode, binge ? priority : 'vidlink')
  const upcoming = movie.release_date > new Date().toISOString().slice(0, 10)
  const available = !upcoming && !!source

  return (
    <div className="playback">
      {playing && available && (
        <PlayerFrame key={source} source={source}
          title={movie.title + (tv ? ' S' + season.season_number + ' E' + episode : '')} />
      )}
      {available && (
        <div className="stream-settings">
          <select aria-label="Video player" value={provider} onChange={event => setProvider(event.target.value)}>
            <option value="binge">BingeAPI</option>
            <option value="vidlink">VidLink (ads)</option>
          </select>
          {binge && (
            <div className="quality-options" role="group" aria-label="Server preference" aria-describedby="provider-note">
              {Object.entries({ auto: 'Auto', hd: 'HD first', '4k': '4K first' }).map(([value, label]) => (
                <button key={value} aria-pressed={priority === value} onClick={() => setPriority(value)}>{label}</button>
              ))}
            </div>
          )}
        </div>
      )}
      {upcoming ? <p role="status">This title hasn’t been released yet.</p> : tv && (
        seasons === undefined ? <p role="status">Loading episodes…</p> :
        seasons === null ? (
          <p role="alert">Couldn’t load episodes. <button onClick={() => {
            setSeasons(undefined)
            setRetry(retry + 1)
          }}>Try again</button></p>
        ) : !season ? <p role="status">No aired episodes available.</p> : (
          <div className="episode-picker">
            <select aria-label="Season" value={selected} onChange={event => {
              setSelected(Number(event.target.value))
              setEpisode(1)
            }}>
              {seasons.map(({ season_number }, index) => (
                <option key={season_number} value={index}>Season {season_number}</option>
              ))}
            </select>
            <select aria-label="Episode" value={episode} onChange={event => setEpisode(Number(event.target.value))}>
              {Array.from({ length: season.episode_count }, (_, i) => (
                <option key={i + 1} value={i + 1}>Episode {i + 1}</option>
              ))}
            </select>
          </div>
        )
      )}
      <div className="play-actions">
        {available && (
          <button className="details-link" onClick={() => onPlay(!playing)} aria-describedby="provider-note">
            {playing ? 'Back to details' : <>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4v16l13-8z" /></svg>
              Play {tv ? 'episode' : 'movie'}
            </>}
          </button>
        )}
        <a href={'https://www.themoviedb.org/' + path + '/watch'} target="_blank" rel="noopener noreferrer">
          Where to watch ↗
        </a>
      </div>
      {available && (
        <small id="provider-note">
          {binge
            ? 'Choose a server preference here. Select 1080p or 4K in the player’s Quality menu when available.'
            : 'VidLink may open ads in new tabs. Availability varies by title.'}
        </small>
      )}
    </div>
  )
}
