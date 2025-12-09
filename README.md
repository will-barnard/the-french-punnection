# The French Punnection

A web app that finds wordplay connections between movies for cine2nerdle games.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file based on `.env.example` and add your TMDB API key:
```
TMDB_API_KEY=your_actual_key
PORT=3000
```

3. Get a TMDB API key from https://www.themoviedb.org/settings/api

## Running

```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

Then open `http://localhost:3000` in your browser.

## Features

- Search for movies and find wordplay connections
- Multiple matching algorithms:
  - Shared words/partial overlaps
  - Opposites/antonyms
  - Rhyming titles
  - Similar sounding titles
  - Funny coincidences (e.g., Dallas Roberts → Dallas Buyers Club)
