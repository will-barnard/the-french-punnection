import { tmdbRateLimiter } from '../utils/rateLimiter.js';

const TMDB_API_KEY = process.env.TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export async function searchMovie(query) {
  return tmdbRateLimiter.execute(async () => {
    const url = `${TMDB_BASE_URL}/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`TMDB API error: ${response.status}`);
    }
    
    const data = await response.json();
    return data.results;
  });
}

export async function getMovieCredits(movieId) {
  // Get movie details
  const movie = await tmdbRateLimiter.execute(async () => {
    const movieUrl = `${TMDB_BASE_URL}/movie/${movieId}?api_key=${TMDB_API_KEY}`;
    const movieResponse = await fetch(movieUrl);
    
    if (!movieResponse.ok) {
      throw new Error(`TMDB API error: ${movieResponse.status}`);
    }
    
    return await movieResponse.json();
  });
  
  // Get credits
  const credits = await tmdbRateLimiter.execute(async () => {
    const creditsUrl = `${TMDB_BASE_URL}/movie/${movieId}/credits?api_key=${TMDB_API_KEY}`;
    const creditsResponse = await fetch(creditsUrl);
    
    if (!creditsResponse.ok) {
      throw new Error(`TMDB API error: ${creditsResponse.status}`);
    }
    
    return await creditsResponse.json();
  });
  
  // Get person details with their known_for movies
  const castWithMovies = await Promise.all(
    credits.cast.map(async (person) => {
      try {
        return await tmdbRateLimiter.execute(async () => {
          const personUrl = `${TMDB_BASE_URL}/person/${person.id}?api_key=${TMDB_API_KEY}&append_to_response=movie_credits`;
          const personResponse = await fetch(personUrl);
          if (personResponse.ok) {
            const personData = await personResponse.json();
            // Get all their movies, preserving genre_ids for filtering
            const movies = (personData.movie_credits?.cast || [])
              .map(m => ({
                id: m.id,
                title: m.title,
                release_date: m.release_date,
                poster_path: m.poster_path,
                media_type: 'movie',
                genre_ids: m.genre_ids || []
              }));
            return {
              ...person,
              known_for: movies
            };
          }
          return person;
        });
      } catch (error) {
        console.error(`Error fetching person ${person.id}:`, error);
        return person;
      }
    })
  );
  
  const crewWithMovies = await Promise.all(
    credits.crew
      .filter(p => ['Director', 'Writer', 'Director of Photography', 'Original Music Composer'].includes(p.job))
      .map(async (person) => {
        try {
          return await tmdbRateLimiter.execute(async () => {
            const personUrl = `${TMDB_BASE_URL}/person/${person.id}?api_key=${TMDB_API_KEY}&append_to_response=movie_credits`;
            const personResponse = await fetch(personUrl);
            if (personResponse.ok) {
              const personData = await personResponse.json();
              // Get all their movies where they had same role, preserving genre_ids for filtering
              const movies = (personData.movie_credits?.crew || [])
                .filter(m => m.job === person.job)
                .map(m => ({
                  id: m.id,
                  title: m.title,
                  release_date: m.release_date,
                  poster_path: m.poster_path,
                  media_type: 'movie',
                  genre_ids: m.genre_ids || []
                }));
              return {
                ...person,
                known_for: movies
              };
            }
            return person;
          });
        } catch (error) {
          console.error(`Error fetching person ${person.id}:`, error);
          return person;
        }
      })
  );
  
  return {
    ...movie,
    cast: castWithMovies,
    crew: crewWithMovies
  };
}

