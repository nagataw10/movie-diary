# Movie Diary

Movie Diary is a standalone, static personal film diary. It does not require Supabase, a backend server, a TMDB account, or sign-in. Each person enters and manages their own films, watch history, ratings, notes, and playlists.

## Data and backups

- Your diary is stored in this browser's local storage on this device.
- Different people can keep separate diaries by using separate browser profiles or devices.
- Data does not sync between devices or browsers. Use **Export archive** to download a JSON backup and **Import archive** to restore it.
- Keep regular backups. Clearing browser data can erase the local diary.
- Large poster images use browser storage too. If storage fills, export your archive and use smaller images.

## Run or publish

Open `index.html` directly in a modern browser, or publish the static files with GitHub Pages. The site does not need a server or environment variables.

## Features

- Add, edit, favorite, and delete films manually.
- Add flexible decimal ratings from 1 to 5 stars.
- Keep watchlist, watched status, watch sessions, reviews, recaps, and spoiler notes.
- Build playlists from films marked as watched.
- Open a film detail page through its default Wikipedia link or a custom IMDb / Wikipedia URL.
- Save favorite clip links per film; YouTube and direct video file URLs show an in-page player.
- Browse search results, history, calendar, and statistics.
- Export and import your diary as JSON.
