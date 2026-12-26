# ROT Community

ROT Community is a place for friends to discover movies at River Oaks Theater, share which showings they're going to, and chat about films. ROT stands for River Oaks Theater.

This is an independent, community-based website and is not affiliated with or associated with The River Oaks Theatre.

## What this repository contains

This is the open-source application code for ROT Community, including the four sections Movies, Community, My Plans, and Profile, the mobile showtime list, and the showtime panel.

The live community site and its member data stay on the hosted app at https://rot-community.apps.grok.bot. This repository does not include member profiles, messages, ticket asks, calendar connections, admin codes, or invitation codes.

The intended GitHub Pages site is https://cameronwal82-max.github.io/rot-community/. GitHub Pages serves only the static frontend. That frontend calls the hosted API at https://rot-community.apps.grok.bot from the origin `https://cameronwal82-max.github.io`, so movie listings, posters, descriptions, trailers, scores, profiles, attendance, messaging, and ticket requests stay on the existing backend. The hosted database is not copied into this repository.

## GitHub Pages

```bash
npm ci
npm run build:pages
```

The static site is written to `out/` for the project path `/rot-community/`. `.github/workflows/pages.yml` builds that folder and deploys it with GitHub Pages. The Pages build sets `NEXT_PUBLIC_API_BASE` to the hosted API and `NEXT_PUBLIC_BASE_PATH` to `/rot-community`.

## Setup

Requirements: Node.js 22 and npm.

```bash
npm ci
cp .env.example .env
npm run build
npm start
```

Open http://127.0.0.1:3000.

Leave `DATABASE_URL` empty to use the local PGlite database. Set `SQLITE_PATH=.rot-community.sqlite` to use a local SQLite file for a self-hosted backend. GitHub Pages cannot run SQLite; the Pages site uses the hosted API instead. Set `OWNER_CLAIM_CODE` or `OWNER_ADMIN_CODE` only in your own environment if you need admin sign-in. Do not commit real codes, passwords, or member data.

Opening a movie shows a verified YouTube trailer when the title and year match, or a YouTube search link when no verified trailer exists. The Letterboxd rating comes from the public film page and is labeled unavailable when a real rating cannot be verified. Showtimes show sold-out status when the theater listing says so. When who's going is unlocked, movie cards, showtimes, Community, members, and My Plans show member names, going or interested, and any seat a member chose to share. Community opens on Who's going. A showing link can open the theater site only to check tickets and seats.

Optional Google Calendar connection needs `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI`. The rest of the site works without them.

If a separate frontend must call this API, set `GITHUB_PAGES_ORIGIN` to that frontend's exact origin.

## Tests

```bash
npm test
```

## Contributing

1. Fork the repository and create a branch.
2. Keep secrets, invitation codes, and member data out of commits.
3. Preserve the independence notice.
4. Do not add third-party movie posters or synopses to the repository.
5. Open a pull request that explains the change and how you checked it.

## License

The project's own code is available under the MIT License. See `LICENSE`.

Movie posters, synopses, titles, showtimes, and other theater or film content are not covered by that license. See `NOTICE`.
