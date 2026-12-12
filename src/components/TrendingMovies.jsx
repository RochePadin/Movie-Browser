import MovieCard from './Moviecard'

export default function TrendingMovies({ movies, onPreview }) {
  return (
    <section id="trending">
      <h2>Trending <em>Now</em></h2>
      {movies.length ? (
        <ul>
          {movies.map((movie, index) => (
            <MovieCard key={movie.id} movie={movie} isTrending rank={index + 1} onPreview={onPreview} />
          ))}
        </ul>
      ) : <p className="feedback">Popular searches will appear here.</p>}
    </section>
  )
}
