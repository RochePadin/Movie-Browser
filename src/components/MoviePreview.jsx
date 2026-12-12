import { useEffect, useRef } from 'react'

export default function MoviePreview({ movie, onClose }) {
  const dialog = useRef(null)
  useEffect(() => {
    dialog.current.showModal()
  }, [])

  return (
    <dialog ref={dialog} aria-labelledby="preview-title" onClose={onClose}
      onClick={event => {
        if (event.target === dialog.current) dialog.current.close()
      }}>
      <article className="preview">
        <button className="close" aria-label="Close preview" onClick={() => dialog.current.close()}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <img alt="" src={movie.poster_path ? 'https://image.tmdb.org/t/p/w500' + movie.poster_path : '/no-movie.png'}
          onError={event => { event.currentTarget.hidden = true }} />
        <div>
          <h2 id="preview-title">{movie.title}</h2>
          <p className="meta">
            {movie.release_date && <span>{movie.release_date.slice(0, 4)}</span>}
            {movie.original_language && <span>{movie.original_language.toUpperCase()}</span>}
            {movie.vote_average > 0 && <strong>{Number(movie.vote_average).toFixed(1)} / 10</strong>}
          </p>
          {movie.overview && <p>{movie.overview}</p>}
        </div>
      </article>
    </dialog>
  )
}
