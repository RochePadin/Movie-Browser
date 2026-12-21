# Movie Browser

A browser for movies, TV series and anime built with React 19, Vite and Tailwind CSS. Express fetches catalog data from TMDB and stores search counts in PostgreSQL. BingeAPI provides the default player.

## Features

- Search movies and series together. Browse Movies, Series or Anime to change the grid and the 3D poster gallery.
- Open a title and choose Play movie or pick a season and episode. The Anime category uses Japanese-language animated TV series. Anime films are also searchable.
- Display movie posters, ratings, languages, and release years
- Show a Trending Now section based on search activity
- Explore an interactive Three.js poster spiral animated with GSAP. Select a poster for a movie preview.
- Press `/` to search and `Esc` to close a preview. Pause the orbit with the motion control or use your device's reduced-motion setting.
- Responsive interface styled with Tailwind CSS

## Getting started

Use Node.js 24 LTS, npm, a running PostgreSQL server and a TMDB API read access token.

1. Run `npm ci` in the project directory.
2. Use an existing database owned by the application role, or create one in `psql` as a database administrator.

   ```sql
   CREATE ROLE movie_browser LOGIN;
   \password movie_browser
   CREATE DATABASE movie_browser OWNER movie_browser;
   ```

3. Copy `.env.example` to `.env.local` if you don't have a local configuration. Set `DATABASE_URL` to the PostgreSQL connection URI and `TMDB_READ_ACCESS_TOKEN` to the TMDB token. If upgrading, rename `VITE_TMDB_READ_ACCESS_TOKEN` to `TMDB_READ_ACCESS_TOKEN`. Keep both values server-side and out of Git.
4. Run `npm run dev` and open [http://127.0.0.1:5173](http://127.0.0.1:5173). Express starts Vite and creates the `movie_searches` table if needed. Existing tables gain a `media_type` column that defaults prior entries to movies. Restart the Node process after server changes.

The server reads environment variables first, then `.env.local` and `.env`. For a private local PostgreSQL instance, setting both `LOCAL_PG_CTL` and `LOCAL_PG_DATA` to the paths of `pg_ctl` and the initialized data directory allows the app to start it when stopped. Leave both unset for a managed service.

## Playback

Select **Play movie** or **Play episode** to load the [BingeAPI player](https://bingeapi.com/docs/). The player may ask for another click or a verification step. TMDB supplies search, posters, season data and the IDs used for playback. The TMDB token stays on the server.

**Auto** uses the default server order. **HD first** and **4K first** prioritize the corresponding server groups. Choose an exact resolution in the player's Quality menu when available. The available resolutions depend on the title and server. Changing the preference, player or episode reloads the embed.

If playback fails, switch to [VidLink](https://vidlink.pro/) in the player list or select **Where to watch** for regional alternatives. VidLink may open advertising tabs. Both providers use external, unsandboxed frames. Neither player loads while browsing or previewing a title. Closing the dialog or selecting **Back to details** stops playback. Verify content rights and provider terms before deployment.

## How search counts work

The browser waits 500 ms after typing before it searches. Express records the first TMDB result for each trimmed, case-sensitive search term. A single PostgreSQL upsert increments the count and refreshes the movie details. Browsing, failed searches and empty results do not increase counts.

| Request | Response |
| --- | --- |
| `GET /api/movies` | Popular movies. Add `?category=series` or `?category=anime` to browse TV. |
| `POST /api/search` with `{"query":"Alien"}` | Matching movies |
| `POST /api/search` with `{"query":"Naruto","scope":"all"}` | Movies and TV series, excluding people |
| `GET /api/series/1396/seasons` | Numbered seasons and episode counts up through the last aired episode |
| `GET /api/trending` | Up to five movie cards ordered by search count |

Trending Now groups the five highest-ranked search terms by media type and TMDB ID. Opening a preview or playing a title does not increase its count. If PostgreSQL is unavailable, browsing and search still work, but searches during the outage are not recorded.

## Optional search history import

Run `npm run import:appwrite` to copy the original project's readable Appwrite rows into PostgreSQL. Restore the source project in the Appwrite console first if it has been paused. The importer uses the original project's guest read permissions. It leaves the source unchanged and merges counts into matching terms without overwriting newer movie details. Retrying skips already imported row IDs. The running app only uses PostgreSQL.

## Verification and production

- `npm test` runs the Express and import tests against temporary PostgreSQL tables. The tests use simulated TMDB and Appwrite responses.
- `npm run lint` checks the code.
- `npm run build` generates the client in `dist`. Run `npm start` or `npm run preview` to serve both the client and API at [http://127.0.0.1:3000](http://127.0.0.1:3000). Set `HOST` and `PORT` to change the listening address.

## Learning Resource and Acknowledgment

I followed **JavaScript Mastery**'s [React JS 19 Full Course 2025](https://www.youtube.com/watch?v=dCLhUialKPQ) for the initial setup, React components, styling, movie search and search optimization.

I independently adapted the original Trending Now implementation to the updated Appwrite TablesDB API when the tutorial steps no longer matched the interface. The current version uses Express and PostgreSQL for that feature.

## Data and API Attribution

Movie information is provided by [The Movie Database (TMDB)](https://www.themoviedb.org/).

This project is an educational project and is not endorsed by or affiliated with JavaScript Mastery, Appwrite, or TMDB.
