# Movie Diary

Movie Diary is a private film archive with a self-managed PostgreSQL schema. Add film information yourself; there is no TMDB dependency. The ASP.NET Core app serves the site and its API, while PostgreSQL stores movies, watch logs, ratings, notes, favorites, and playlists.

## Free online setup

This project includes a Render Blueprint for the app and uses a free Supabase PostgreSQL project for persistent data.

1. Push this repository to your GitHub account.
2. Create a free Supabase project. In its database connection settings, copy the **Session pooler URI**. Use that URI for hosted app connections.
3. In Render, create a new Blueprint connected to this GitHub repository and select the included `render.yaml`.
4. When prompted, paste the Supabase Session pooler URI for `MOVIEDIARY_DATABASE_URL`. Render generates a private `MOVIEDIARY_ACCESS_KEY` for the diary.
5. Deploy and open the Render URL. On first connection, enter the generated access key from the Render service's environment settings.

Do not commit either secret to GitHub. Render Free sleeps after inactivity and can take about a minute to wake. Supabase Free can pause projects after a week of low activity; resume the project in Supabase when needed. Its free database includes 500 MB and the free plan does not include automatic backups. Export the Movie Diary JSON backup regularly.

## Run locally with Docker

Requirements: Docker Desktop with Docker Compose.

In PowerShell, from the project root:

```powershell
$env:MOVIEDIARY_ACCESS_KEY = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$env:MOVIEDIARY_DB_PASSWORD = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
docker compose up --build
```

Open <http://localhost:8080>. The local Postgres database is stored in a Docker volume named `movie-diary-data`.

## App features

- Manual film entry with year, director, synopsis, genre, runtime, and poster.
- Decimal star ratings from 1 to 5.
- Edit or delete film details.
- Multiple viewing sessions, reviews, story recaps, and spoiler flags.
- Watchlist, favorites, playlists containing watched films, calendar, search, and statistics.
- JSON archive backup and restore.

The hosted app uses a single private access key, so every authorized device shares the same personal archive. The database URL and key are supplied as secret environment variables. The PostgreSQL schema is initialized automatically on app requests, including after the free database resumes from a pause.
