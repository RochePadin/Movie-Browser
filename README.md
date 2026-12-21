# Movie Browser

[![Checks](https://github.com/RochePadin/Movie-Browser/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/RochePadin/Movie-Browser/actions/workflows/checks.yml)

Browse popular movies, TV series, and anime. Search across all three, open a poster to preview a title, or choose an episode to play. **Trending Now** shows what people have searched for on this installation.

The React 19 client uses Vite and Tailwind CSS. Three.js and GSAP animate the poster gallery. An Express server fetches catalog data from [TMDB](https://www.themoviedb.org/) and records successful searches in PostgreSQL.

## Run locally

Use Node.js 24, npm, PostgreSQL, and a [TMDB API Read Access Token](https://developer.themoviedb.org/docs/authentication-application).

1. Install the dependencies from the repository root.

   ```sh
   npm ci
   ```

2. Use a database owned by the app's PostgreSQL role. To create both, run these commands in `psql` as a database administrator.

   ```sql
   CREATE ROLE movie_browser LOGIN;
   \password movie_browser
   CREATE DATABASE movie_browser OWNER movie_browser;
   ```

3. If you don't have a local configuration, copy [`.env.example`](.env.example) to `.env.local`. Replace both placeholders.

   | Variable | Value |
   | --- | --- |
   | `TMDB_READ_ACCESS_TOKEN` | The read token from your TMDB account, without the `Bearer` prefix |
   | `DATABASE_URL` | The PostgreSQL connection URI for the app's database |

4. Run `npm run dev` and open [Movie Browser](http://127.0.0.1:5173). You should see popular movies in the gallery and the grid. Search for a title to populate **Trending Now**.

Express starts Vite and creates the `movie_searches` table. On an existing database, it adds the `media_type` column if needed and treats earlier entries as movies. Restart the server after changes to `server/` or your environment.

The server checks environment variables first, then `.env.local`, then `.env`. To let the app start a stopped local PostgreSQL instance, set `LOCAL_PG_CTL` to the `pg_ctl` executable and `LOCAL_PG_DATA` to the initialized data directory. Leave both unset for a managed database.

## Browse and play

- Select **Movies**, **Series**, or **Anime** under **Browse** to change the grid and gallery. **Anime** lists Japanese-language animated series. Search also finds anime films.
- Press `/` to focus search. Select a poster to see the synopsis, rating, language, and release year when available. Press `Esc` to close the preview.
- Select **Pause motion** to stop the gallery. It also respects your device's reduced-motion setting.
- Choose **Play movie**, or pick a season and an aired episode and select **Play episode**. **Where to watch** opens TMDB's regional viewing options.

Playback loads an external player only after you press play. BingeAPI is the default. **Auto** uses its default server order. **HD first** and **4K first** change server priority. Available resolutions depend on the title and server.

If playback stalls, press play inside the frame or switch to **VidLink (ads)**. VidLink may open advertising tabs. Changing the player, preference, or episode reloads the frame. **Back to details** stops playback.

## How titles reach Trending Now

The browser waits 500 ms after you stop typing. When a search returns results, Express stores the first match and increments the count for the trimmed, case-sensitive query. Browsing, previews, playback, failed searches, and empty results leave counts unchanged.

The trending API returns titles and counts for the five most frequent queries. The response omits the query text. The client groups those results by media type and TMDB ID, adds the counts, and ranks the titles. Two queries that match the same movie produce one card.

If PostgreSQL goes offline, you can still browse and search. Searches during the outage don't count toward the rankings.

| Request | Result |
| --- | --- |
| `GET /api/movies` | Popular movies. Use `?category=series` or `?category=anime` for TV. |
| `POST /api/search` with `{"query":"Alien"}` | Movies matching the query |
| `POST /api/search` with `{"query":"Naruto","scope":"all"}` | Movies and TV series, as in the search field |
| `GET /api/series/1396/seasons` | Numbered seasons and episode counts through the last aired episode |
| `GET /api/trending` | Up to five search records before the client groups them |

## Check and serve the production build

| Command | What it does |
| --- | --- |
| `npm test` | Tests the API, import, rankings, poster layout, playback URLs, and client environment. Database tests use temporary PostgreSQL tables. |
| `npm run lint` | Checks JavaScript and JSX with ESLint. |
| `npm audit` | Checks dependencies against published advisories. |
| `npm run build` | Builds the client in `dist/`. |
| `npm start` or `npm run preview` | Serves the built client and Express API at [http://127.0.0.1:3000](http://127.0.0.1:3000). |

Deploy the Node server with the built client and a PostgreSQL database. Set `HOST` and `PORT` for your host. Store the TMDB token and database URL in the host's secret settings. Review the [security guide](SECURITY.md), playback rights, and provider terms before public deployment.

## Upgrade from the Appwrite version

If you deployed a client with `VITE_TMDB_READ_ACCESS_TOKEN`, rotate that token and set `TMDB_READ_ACCESS_TOKEN` on the server. Remove the old variable.

Only the [history importer](scripts/import-appwrite.js) uses Appwrite. Skip this step for a fresh installation.

If the original Appwrite project is paused, restore it first. Run `npm run import:appwrite` to copy its guest-readable search history into PostgreSQL. The importer merges counts, keeps newer title details, and skips previously imported row IDs on retries.

## Credits

I started with JavaScript Mastery's [React JS 19 Full Course 2025](https://www.youtube.com/watch?v=dCLhUialKPQ) for the React components, styling, and movie search. I adapted the original rankings to Appwrite TablesDB and later moved search tracking to Express and PostgreSQL.

[The Movie Database](https://www.themoviedb.org/) supplies catalog data and artwork. [This product uses the TMDB API but is not endorsed or certified by TMDB.](https://developer.themoviedb.org/docs/faq) This educational project is independent of JavaScript Mastery and Appwrite.
