export function MovieMeta({ movie }) {
  const rating = Number(movie.vote_average)
  return (
    <span className="movie-meta">
      <span className="rating">
        <img src="/star.svg" alt="Rating" width="15" height="15" />
        {Number.isFinite(rating) && rating > 0 ? rating.toFixed(1) : 'N/A'}
      </span>
      {movie.release_date && <span>{movie.release_date.slice(0, 4)}</span>}
      {movie.original_language && <span>{movie.original_language.toUpperCase()}</span>}
      {movie.media_type === 'tv' && <span>{movie.original_language === 'ja' && movie.genre_ids?.includes(16) ? 'Anime' : 'Series'}</span>}
    </span>
  )
}

export function MovieArt({ movie, backdrop = false }) {
  const wide = backdrop && movie.backdrop_path
  const path = wide || movie.poster_path
  return (
    <img key={path} className={wide ? 'backdrop' : 'poster'} alt="" loading="lazy"
      src={path ? 'https://image.tmdb.org/t/p/' + (wide ? 'w1280' : 'w500') + path : '/no-movie.png'}
      onError={event => {
        const image = event.currentTarget
        if (wide) image.hidden = true
        else if (!image.src.endsWith('/no-movie.png')) image.src = '/no-movie.png'
      }} />
  )
}

export default function MovieCard({ movie, onPreview }) {
  const title = movie.title || 'Untitled Movie'
  return (
    <li>
      <button className="movie-button" onClick={() => onPreview(movie)} title={title}>
        <span className="movie-card"><MovieArt movie={movie} /></span>
        <span className="movie-title"><span className="sr-only">Preview </span>{title}</span>
        <MovieMeta movie={movie} />
      </button>
    </li>
  )
}
