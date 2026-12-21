import { MovieArt, MovieMeta } from './Moviecard'
import { mediaKey } from '../lib/trending'
import Spinner from './Spinner'

export default function TrendingMovies({ movies, popular, results, onPreview }) {
  return (
    <section id="trending">
      <div className="section-heading">
        <h2>Trending <em>Now</em></h2>
        <span>Most searched</span>
      </div>
      {movies === undefined ? <Spinner /> : movies?.length ? (
        <ol className="ranking">
          {movies.map((row, index) => {
            const matches = item => mediaKey(item) === mediaKey(row)
            const movie = results?.find(matches) || popular.find(matches) || row
            return (
              <li key={mediaKey(row)}>
                <button className="ranked-film" onClick={() => onPreview(movie)}>
                  <MovieArt movie={movie} backdrop={index === 0} />
                  <span className="rank">{String(index + 1).padStart(2, '0')}</span>
                  <span className="rank-details">
                    <span className="movie-title">{movie.title || 'Untitled Movie'}</span>
                    <MovieMeta movie={movie} />
                    <span className="search-count">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 18 7-7 4 4 7-9m-7 0h7v7" /></svg>
                      {row.count} {row.count === 1 ? 'search' : 'searches'}
                    </span>
                  </span>
                  {index === 0 && <span className="details-link">View details
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7" /></svg>
                  </span>}
                </button>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="feedback" role="status">
          {movies === null ? 'Trending movies are temporarily unavailable.' : 'Popular searches will appear here.'}
        </p>
      )}
    </section>
  )
}
