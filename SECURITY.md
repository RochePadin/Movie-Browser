# Security

## Report a vulnerability

[Send a private report on GitHub](https://github.com/RochePadin/Movie-Browser/security/advisories/new). Include the affected commit, the impact, and steps to reproduce the issue with sample data. Remove tokens, database URLs, and personal search queries from logs and screenshots.

If a credential reaches GitHub or a browser build, revoke or rotate it immediately. Update the server environment and restart the app. Removing a file from the latest commit leaves earlier copies in Git history.

## Keep credentials on the server

- Store `TMDB_READ_ACCESS_TOKEN` and `DATABASE_URL` in `.env.local` during development. Use the host's secret settings in production.
- Keep [`.env.example`](.env.example) limited to placeholders. Keep private files out of `public/`, which Vite copies into the client build.
- If you deployed the old `VITE_TMDB_READ_ACCESS_TOKEN` client, rotate that token. Vite now exposes only its built-in variables to the client. The [environment test](test/environment.test.js) checks both development and build settings.
- Use a dedicated PostgreSQL role. The app stores successful search terms in plain text. Limit access to the database and its backups.

## Review changes

The [checks workflow](.github/workflows/checks.yml) runs on pull requests and pushes to `main`. It checks tracked files against ignore rules, looks for JWTs and PostgreSQL URLs with passwords, and runs the audit, lint, tests, and build. High and critical npm advisories fail the check. CI uses a local PostgreSQL database and simulated catalog responses.

GitHub [push protection](https://docs.github.com/en/code-security/concepts/secret-security/push-protection) blocks recognized secrets before a push completes. Neither scanner catches every credential. Review `git diff --cached` before you commit.

[Dependabot](.github/dependabot.yml) checks npm packages and GitHub Actions weekly. Review security updates and check the test results before merging.

## Before deployment

Serve the production build through Express. Keep the development server local. Review the playback providers before enabling public access. The players run in third-party frames without a sandbox, and VidLink can open advertising tabs.
