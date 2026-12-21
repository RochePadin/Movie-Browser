import { useEffect, useRef, useState } from 'react'
import { MovieArt, MovieMeta } from './Moviecard'
import Playback from './Playback'

export default function MoviePreview({ movie, onClose }) {
  const dialog = useRef(null)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    dialog.current.showModal()
  }, [])

  return (
    <dialog ref={dialog} className={playing ? 'watching' : ''} aria-labelledby="preview-title" onClose={onClose}
      onClick={event => {
        if (event.target === dialog.current) dialog.current.close()
      }}>
      <button className="close" aria-label="Close preview" onClick={() => dialog.current.close()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
      <article className="preview">
        {!playing && movie.backdrop_path && <MovieArt movie={movie} backdrop />}
        <div className="preview-copy">
          {!playing && <MovieArt movie={movie} />}
          <div>
            <h2 id="preview-title">{movie.title || 'Untitled'}</h2>
            {!playing && <MovieMeta movie={movie} />}
          </div>
          <Playback movie={movie} playing={playing} onPlay={next => {
            dialog.current.querySelector('article').scrollTop = 0
            setPlaying(next)
          }} />
          {!playing && <p>{movie.overview || 'No synopsis available.'}</p>}
        </div>
      </article>
    </dialog>
  )
}
