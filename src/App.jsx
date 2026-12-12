import { useEffect, useState } from 'react';
import { useDebounce, useMedia } from 'react-use';
import Search from './components/search';
import Spinner from './components/Spinner';
import MovieCard from './components/Moviecard';
import TrendingMovies from './components/TrendingMovies';
import Navigation from './components/Navigation';
import PosterOrbit from './components/PosterOrbit';
import MoviePreview from './components/MoviePreview';

const App = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [popular, setPopular] = useState([]);
  const [preview, setPreview] = useState(null);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const searching = !!searchTerm.trim();
  const isLoading = result?.query !== searchTerm.trim();

  useDebounce(() => setQuery(searchTerm.trim()), 500, [searchTerm]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadTrending() {
      try {
        const response = await fetch('/api/trending', { signal });
        if (!response.ok) throw new Error('Could not load trending movies');
        const movies = await response.json();
        if (!signal.aborted) setTrendingMovies(movies);
      } catch (error) {
        if (!signal.aborted) console.error(error);
      }
    }

    async function loadMovies() {
      try {
        const response = query
          ? await fetch('/api/search', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ query }),
              signal,
            })
          : await fetch('/api/movies', { signal });
        if (!response.ok) throw new Error('Could not fetch movies');
        const movies = await response.json();
        if (signal.aborted) return;
        if (!query) setPopular(movies);
        setResult({ query, movies });
        if (query && movies.length) loadTrending();
      } catch (error) {
        if (signal.aborted) return;
        console.error(error);
        setResult({ query, error: 'Error fetching movies. Please try again later.' });
      }
    }

    if (!query) loadTrending();
    loadMovies();
    return () => controller.abort();
  }, [query]);

  const trending = (
    <TrendingMovies movies={trendingMovies} onPreview={movie =>
      setPreview(popular.find(item => item.id === movie.movie_id) || movie)} />
  );

  return (
    <>
      <Navigation paused={paused} reduced={reduced} searching={searching}
        onPause={() => setPaused(!paused)} onHome={() => setSearchTerm('')} />
      <main id="home" className={searching ? 'searching' : ''}>
        <div className="hero">
          <div className="hero-copy">
            <div className="intro">
              <div>
                <h1>Watch and be one <br />with the <em>movies</em></h1>
                <p>Discover your next favorite film.</p>
              </div>
            </div>
            <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} setFocused={setFocused} />
          </div>
          <a className="explore" href="#trending" inert={searching}>
            Explore
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v17m-7-7 7 7 7-7" /></svg>
          </a>
          <div className="gallery" inert={searching}>
            <div className="tracks" aria-hidden="true" />
            {!!popular.length && (
              <PosterOrbit movies={popular} paused={paused || searching || !!preview}
                reduced={reduced} focused={focused} onPreview={setPreview} />
            )}
          </div>
        </div>

        {!searching && trending}

        <section className="all-movies" id="movies" aria-busy={isLoading}>
          <h2>{searching ? 'Search Results' : 'Popular Movies'}</h2>

          {isLoading ? (
            <Spinner />
          ) : result.error ? (
            <p className="feedback" role="alert">{result.error}</p>
          ) : !result.movies.length ? (
            <p className="feedback" role="status">No movies found. Try another title.</p>
          ) : (
            <ul>
              {result.movies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} onPreview={setPreview} />
              ))}
            </ul>
          )}
        </section>
        {searching && trending}
      </main>
      <footer>
        <a href="https://www.themoviedb.org/">Movie data by TMDB</a>
        <a href="#home" onClick={() => setSearchTerm('')}>Back to top</a>
      </footer>
      {preview && <MoviePreview movie={preview} onClose={() => setPreview(null)} />}
    </>
  );
};

export default App;
