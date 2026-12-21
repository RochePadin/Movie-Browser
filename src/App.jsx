import { useEffect, useState } from 'react';
import { useDebounce, useMedia } from 'react-use';
import Search from './components/search';
import Spinner from './components/Spinner';
import MovieCard from './components/Moviecard';
import TrendingMovies from './components/TrendingMovies';
import Navigation from './components/Navigation';
import PosterOrbit from './components/PosterOrbit';
import MoviePreview from './components/MoviePreview';
import { groupTrending, mediaKey } from './lib/trending';

const App = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Movies');
  const [result, setResult] = useState(null);
  const [trendingMovies, setTrendingMovies] = useState();
  const [retry, setRetry] = useState(0);
  const [popular, setPopular] = useState([]);
  const [preview, setPreview] = useState(null);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const searching = !!searchTerm.trim();
  const browseCategory = query ? null : category;
  const isLoading = result?.query !== searchTerm.trim() || (!searching && result?.category !== category);
  const successfulSearch = result?.movies?.length ? result.query : '';

  useDebounce(() => setQuery(searchTerm.trim()), 500, [searchTerm]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadTrending() {
      try {
        const response = await fetch('/api/trending', { signal });
        if (!response.ok) throw new Error('Could not load trending movies');
        const movies = await response.json();
        if (!signal.aborted) setTrendingMovies(groupTrending(movies));
      } catch {
        if (!signal.aborted) setTrendingMovies(null);
      }
    }

    loadTrending();
    return () => controller.abort();
  }, [successfulSearch, retry]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadMovies() {
      try {
        const response = query
          ? await fetch('/api/search', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ query, scope: 'all' }),
              signal,
            })
          : await fetch(browseCategory === 'Movies' ? '/api/movies' : '/api/movies?category=' + browseCategory.toLowerCase(), { signal });
        if (!response.ok) throw new Error('Could not fetch movies');
        const movies = await response.json();
        if (signal.aborted) return;
        if (!query && movies.length) setPopular(movies);
        setResult({ query, category: browseCategory, movies });
      } catch {
        if (signal.aborted) return;
        setResult({ query, category: browseCategory, error: 'Couldn’t load titles. Check your connection and try again.' });
      }
    }

    loadMovies();
    return () => controller.abort();
  }, [query, browseCategory, retry]);

  const trending = <TrendingMovies movies={trendingMovies} popular={popular}
    results={result?.movies} onPreview={setPreview} />;

  function retryMovies() {
    setResult(null);
    setRetry(retry + 1);
  }

  return (
    <>
      <Navigation paused={paused} reduced={reduced} searching={searching}
        onPause={() => setPaused(!paused)} onHome={() => setSearchTerm('')} />
      <main id="home" className={searching ? 'searching' : ''}>
        <div className="hero">
          <div className="hero-copy">
            <div className="intro">
              <div>
                <h1><span>Watch and be one</span> <br />with the <em>movies</em></h1>
                <p>Discover movies, series and anime.</p>
              </div>
            </div>
            <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} setFocused={setFocused} />
            {!searching && !isLoading && !result.movies?.length && (
              <button className="retry" onClick={retryMovies}>Reload movie gallery</button>
            )}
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
          <div className="section-heading catalog-heading">
            <h2>{searching ? 'Search Results' : 'Popular ' + category}</h2>
            {!searching ? (
              <div className="categories" role="group" aria-label="Browse by type">
                {['Movies', 'Series', 'Anime'].map(label => (
                  <button key={label} aria-pressed={category === label}
                    onClick={() => setCategory(label)}>{label}</button>
                ))}
              </div>
            ) : !isLoading && result.movies?.length > 0 && (
              <span>{result.movies.length} {result.movies.length === 1 ? 'title' : 'titles'}</span>
            )}
          </div>

          {isLoading ? (
            <Spinner />
          ) : result.error ? (
            <p className="feedback" role="alert">{result.error} <button onClick={retryMovies}>Try again</button></p>
          ) : !result.movies.length && searching ? (
            <p className="feedback" role="status">No matches found. Try another title or <a href="#home" onClick={() => setSearchTerm('')}>browse popular {category.toLowerCase()}</a>.</p>
          ) : !result.movies.length ? (
            <p className="feedback" role="status">No popular {category.toLowerCase()} available. <button onClick={retryMovies}>Try again</button></p>
          ) : (
            <ul>
              {result.movies.map((movie) => (
                <MovieCard key={mediaKey(movie)} movie={movie} onPreview={setPreview} />
              ))}
            </ul>
          )}
        </section>
        {searching && trending}
      </main>
      <footer>
        <a href="https://www.themoviedb.org/">Catalog by TMDB</a>
        <a href="#home" onClick={() => setSearchTerm('')}>Back to top
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V4m-7 7 7-7 7 7" /></svg>
        </a>
      </footer>
      {preview && <MoviePreview movie={preview} onClose={() => setPreview(null)} />}
    </>
  );
};

export default App;
