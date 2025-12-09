import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { searchMovie, getMovieCredits } from './services/tmdb.js';
import { findWordplayConnections } from './services/wordplay.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Search for a movie
app.get('/api/search', async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) {
      return res.status(400).json({ error: 'Query parameter required' });
    }
    
    const results = await searchMovie(query);
    
    // Filter out documentaries, shorts, music/concert films, and adult content
    // Genres to exclude: Documentary (99), Short (10702), Music (10402)
    const excludedGenres = [99, 10702, 10402];
    const filteredResults = results.filter(movie => {
      // Filter by adult flag
      if (movie.adult === true) {
        return false;
      }
      // Filter by genre IDs
      if (movie.genre_ids && movie.genre_ids.length > 0) {
        return !excludedGenres.some(genre => movie.genre_ids.includes(genre));
      }
      return true;
    });
    
    res.json(filteredResults);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Failed to search movies' });
  }
});

// Get wordplay connections for a movie
app.get('/api/connections/:movieId', async (req, res) => {
  try {
    const { movieId } = req.params;
    console.log(`Getting connections for movie ID: ${movieId}`);
    const credits = await getMovieCredits(movieId);
    
    console.log(`Movie: ${credits.title}`);
    console.log(`Cast members: ${credits.cast.length}`);
    console.log(`Crew members: ${credits.crew.length}`);
    
    // Get all movies from cast and crew
    const allMovies = new Map();
    
    // Add cast movies
    for (const person of credits.cast) {
      if (person.known_for && person.known_for.length > 0) {
        person.known_for.forEach(movie => {
          if (movie.id !== parseInt(movieId) && movie.title) {
            allMovies.set(movie.id, {
              ...movie,
              connection: { type: 'actor', name: person.name }
            });
          }
        });
      }
    }
    
    // Add crew movies
    for (const person of credits.crew) {
      if (person.known_for && person.known_for.length > 0) {
        person.known_for.forEach(movie => {
          if (movie.id !== parseInt(movieId) && movie.title) {
            if (!allMovies.has(movie.id)) {
              allMovies.set(movie.id, {
                ...movie,
                connection: { type: person.job.toLowerCase(), name: person.name }
              });
            }
          }
        });
      }
    }
    
    const moviesList = Array.from(allMovies.values());
    console.log(`Total candidate movies: ${moviesList.length}`);
    
    const connections = findWordplayConnections(credits.title, moviesList);
    console.log(`Found ${connections.length} wordplay connections before filtering`);
    
    // Filter out documentaries, shorts, music/concert films, and adult content from the final connections
    // Genres to exclude: Documentary (99), Short (10702), Music (10402)
    const excludedGenres = [99, 10702, 10402];
    
    // Non-fiction title indicators to filter out
    const nonFictionPatterns = [
      /^the making of/i,
      /^making of/i,
      /^behind the scenes/i,
      /^biography:/i,
      /^bio:/i,
      /: a documentary/i,
      /: the documentary/i,
      /^documentary:/i,
      /^untold story/i,
      /^the untold story/i,
      /^the true story/i,
      /^true story of/i,
      /^the real/i,
      /^life of/i,
      /^the life of/i,
      /^story of/i,
      /^the story of/i,
      /^history of/i,
      /^the history of/i,
      /: uncut/i,
      /: uncensored/i,
      /: raw/i,
      /: live/i,
      /^inside/i,
      /^exploring/i,
      /^journey of/i,
      /^the journey/i,
      /^portrait of/i,
      /^a portrait of/i,
      /^tales from/i,
      /^secrets of/i,
      /^the secrets of/i,
      /^mysteries of/i,
      /^the mysteries of/i,
      /^in search of/i,
      /: revealed/i,
      /: the story/i,
      /^interview/i,
      /^exclusive:/i,
      /^special:/i,
      /^remembering/i,
      /: the .+ story$/i,
      /^tribute to/i,
      /^a tribute to/i,
      /^celebrating/i,
      /^in memory of/i,
      /^honoring/i,
      /: in concert/i,
      /: live in/i,
      /: the concert/i,
      /: live at/i,
      /^live at/i,
      /^live in/i,
      / live$/i,
      /: world tour/i,
      /: the tour/i
    ];
    
    const filteredConnections = connections.filter(conn => {
      const movie = conn.movie;
      
      // Filter by adult flag
      if (movie.adult === true) {
        console.log(`Filtering out "${movie.title}" - adult content`);
        return false;
      }
      
      // Check genre_ids if available
      if (movie.genre_ids && movie.genre_ids.length > 0) {
        const hasExcludedGenre = excludedGenres.some(genre => movie.genre_ids.includes(genre));
        if (hasExcludedGenre) {
          console.log(`Filtering out "${movie.title}" due to excluded genre`);
          return false;
        }
      }
      
      // Check for non-fiction title patterns
      const movieTitle = movie.title;
      for (const pattern of nonFictionPatterns) {
        if (pattern.test(movieTitle)) {
          console.log(`Filtering out "${movie.title}" - non-fiction indicator detected`);
          return false;
        }
      }
      
      // Filter out exact name matches (stand-up specials often titled with just the performer's name)
      // Check if movie title exactly matches the connection person's name
      if (conn.connection && conn.connection.name) {
        const personName = conn.connection.name.toLowerCase().trim();
        const movieTitle = movie.title.toLowerCase().trim();
        
        // Split person name into parts (first, middle, last)
        const nameParts = personName.split(/\s+/);
        
        // Check for exact match
        if (movieTitle === personName) {
          console.log(`Filtering out "${movie.title}" - exact full name match with ${conn.connection.name}`);
          return false;
        }
        
        // Check if title starts with person's name followed by colon (e.g., "Henry Rollins: Raw")
        if (movieTitle.startsWith(personName + ':')) {
          console.log(`Filtering out "${movie.title}" - name with colon match with ${conn.connection.name}`);
          return false;
        }
        
        // Check if title is just last name (for single-named performers or last name specials)
        if (nameParts.length > 1 && movieTitle === nameParts[nameParts.length - 1]) {
          console.log(`Filtering out "${movie.title}" - last name match with ${conn.connection.name}`);
          return false;
        }
        
        // Check if title starts with last name and colon
        if (nameParts.length > 1 && movieTitle.startsWith(nameParts[nameParts.length - 1] + ':')) {
          console.log(`Filtering out "${movie.title}" - last name with colon match with ${conn.connection.name}`);
          return false;
        }
        
        // Check if full name appears at start of title followed by special characters or common words
        const namePattern = new RegExp(`^${personName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[:\\s-]`, 'i');
        if (namePattern.test(movieTitle)) {
          console.log(`Filtering out "${movie.title}" - name pattern match with ${conn.connection.name}`);
          return false;
        }
      }
      
      return true;
    });
    
    console.log(`Found ${filteredConnections.length} wordplay connections after filtering`);
    
    res.json({
      sourceMovie: credits.title,
      connections: filteredConnections
    });
  } catch (error) {
    console.error('Connections error:', error);
    res.status(500).json({ error: 'Failed to get connections' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
