# Movie Diary

Movie Diary is a personal film diary. Each person manages their own films, watch history, ratings, notes, and playlists. Manual entry works without TMDB. An optional Vercel Function provides TMDB search and form autofill.

## Data and backups

- Your diary is stored in this browser's local storage on this device.
- Different people can keep separate diaries by using separate browser profiles or devices.
- Data does not sync between devices or browsers. Use **Export archive** to download a JSON backup and **Import archive** to restore it.
- Keep regular backups. Clearing browser data can erase the local diary.
- Large poster images use browser storage too. If storage fills, export your archive and use smaller images.

## Run or publish

Open `index.html` directly for manual entry. TMDB search requires the Vercel Function, so deploy to Vercel or run `vercel dev` locally.

## Optional TMDB integration

1. In your [TMDB account API settings](https://www.themoviedb.org/settings/api), copy **API Read Access Token** from the API section.
2. In Vercel, open the project, then **Settings → Environment Variables**. Add `TMDB_READ_TOKEN` with the token as its value. Select Production and any Preview environments you use.
3. Redeploy the project after adding the variable. Never commit the token or put it in `index.html` or browser JavaScript.
4. Open **Add a film → Film Info → Find details with TMDB**, choose Movie or Series, search and select a result. Review the fields before saving. For people, open **Film People → Add person** and use the TMDB panel.

For local development, put `TMDB_READ_TOKEN=your_token` in `.env.local` and run `vercel dev`. This file is ignored by Git. The app keeps your diary and personal ratings in browser storage as before.

TMDB attribution appears in the About & Credits footer. TMDB offers the API for non-commercial use with attribution; review its terms for commercial use.

## Features

- Add, edit, favorite, and delete films manually.
- Add flexible decimal ratings from 1 to 5 stars.
- Keep watchlist, watched status, watch sessions, reviews, recaps, and spoiler notes.
- Build playlists from films marked as watched.
- Open a film detail page through its default Wikipedia link or a custom IMDb / Wikipedia URL.
- Save favorite clip links per film; YouTube and direct video file URLs show an in-page player.
- Browse search results, history, calendar, and statistics.
- Export and import your diary as JSON.
