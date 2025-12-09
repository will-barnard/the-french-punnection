import { antonyms } from '../data/antonyms.js';
import { synonyms } from '../data/synonyms.js';
import { 
  getWords, 
  normalizeTitle, 
  calculateLevenshtein,
  getPhonetic,
  findRhymes
} from '../utils/textUtils.js';

export function findWordplayConnections(sourceTitle, movies) {
  const connections = [];
  
  for (const movie of movies) {
    const targetTitle = movie.title || movie.name;
    const matches = [];
    
    // Priority order: shared words, opposites, similar-sounding, synonyms, funny coincidence
    
    // 1. Shared words or partial overlaps (highest priority)
    const sharedWords = findSharedWords(sourceTitle, targetTitle);
    if (sharedWords.length > 0) {
      matches.push({
        type: 'shared_words',
        description: `Shared words: ${sharedWords.join(', ')}`,
        score: sharedWords.length * 10,
        priority: 1
      });
    }
    
    // 2. Opposites / antonym matching
    const antonymMatch = findAntonyms(sourceTitle, targetTitle);
    if (antonymMatch) {
      matches.push({
        type: 'antonym',
        description: `Opposites: ${antonymMatch}`,
        score: 15,
        priority: 2
      });
    }
    
    // 3. Same-structure / similar-sounding titles
    const similarity = calculateSimilarity(sourceTitle, targetTitle);
    if (similarity > 0.6) {
      matches.push({
        type: 'similar_sound',
        description: `Similar sounding (${Math.round(similarity * 100)}% match)`,
        score: Math.round(similarity * 10),
        priority: 3
      });
    }
    
    // 4. Synonym matching
    const synonymMatch = findSynonyms(sourceTitle, targetTitle);
    if (synonymMatch) {
      matches.push({
        type: 'synonym',
        description: `Similar words: ${synonymMatch}`,
        score: 12,
        priority: 4
      });
    }
    
    // 5. Rhyming or near-rhyming
    // const rhyme = findRhymes(sourceTitle, targetTitle);
    // if (rhyme) {
    //   matches.push({
    //     type: 'rhyme',
    //     description: `Rhymes: ${rhyme}`,
    //     score: 12,
    //     priority: 5
    //   });
    // }
    
    // 5. Funny coincidence matches (word in title matches person name) - lowest priority
    const coincidence = findCoincidence(sourceTitle, targetTitle, movie.connection);
    if (coincidence) {
      matches.push({
        type: 'coincidence',
        description: `Funny coincidence: ${coincidence}`,
        score: 20,
        priority: 5
      });
    }
    
    if (matches.length > 0) {
      // Sort matches by priority order
      matches.sort((a, b) => a.priority - b.priority);
      
      const totalScore = matches.reduce((sum, m) => sum + m.score, 0);
      const lowestPriority = Math.min(...matches.map(m => m.priority));
      connections.push({
        movie: {
          id: movie.id,
          title: targetTitle,
          year: movie.release_date?.substring(0, 4) || '',
          poster: movie.poster_path,
          genre_ids: movie.genre_ids || [],
          adult: movie.adult || false
        },
        connection: movie.connection,
        matches,
        score: totalScore,
        priority: lowestPriority
      });
    }
  }
  
  // Sort by priority (lowest number first), then by score descending
  return connections.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return b.score - a.score;
  });
}

function findSharedWords(title1, title2) {
  const words1 = getWords(title1);
  const words2 = getWords(title2);
  
  const shared = words1.filter(w => words2.includes(w));
  
  // Also check for partial word matches (substrings)
  const partial = [];
  for (const w1 of words1) {
    for (const w2 of words2) {
      if (w1.length > 3 && w2.length > 3) {
        if (w1.includes(w2) || w2.includes(w1)) {
          if (!shared.includes(w1) && !shared.includes(w2)) {
            partial.push(`${w1}~${w2}`);
          }
        }
      }
    }
  }
  
  return [...shared, ...partial];
}

function findAntonyms(title1, title2) {
  const words1 = getWords(title1);
  const words2 = getWords(title2);
  
  for (const w1 of words1) {
    for (const w2 of words2) {
      // Check if antonyms[w1] is an array and includes w2
      if (Array.isArray(antonyms[w1]) && antonyms[w1].includes(w2)) {
        return `${w1} ↔ ${w2}`;
      }
      // Check if antonyms[w2] is an array and includes w1
      if (Array.isArray(antonyms[w2]) && antonyms[w2].includes(w1)) {
        return `${w1} ↔ ${w2}`;
      }
    }
  }
  
  return null;
}

function findSynonyms(title1, title2) {
  const words1 = getWords(title1);
  const words2 = getWords(title2);
  
  for (const w1 of words1) {
    for (const w2 of words2) {
      if (w1 !== w2) {
        // Check if synonyms[w1] is an array and includes w2
        if (Array.isArray(synonyms[w1]) && synonyms[w1].includes(w2)) {
          return `${w1} ≈ ${w2}`;
        }
        // Check if synonyms[w2] is an array and includes w1
        if (Array.isArray(synonyms[w2]) && synonyms[w2].includes(w1)) {
          return `${w1} ≈ ${w2}`;
        }
      }
    }
  }
  
  return null;
}

function calculateSimilarity(title1, title2) {
  const norm1 = normalizeTitle(title1);
  const norm2 = normalizeTitle(title2);
  
  const distance = calculateLevenshtein(norm1, norm2);
  const maxLength = Math.max(norm1.length, norm2.length);
  
  return 1 - (distance / maxLength);
}

function findCoincidence(sourceTitle, targetTitle, connection) {
  if (!connection || !connection.name) return null;
  
  const words = getWords(targetTitle);
  const nameWords = getWords(connection.name);
  
  // Check if any word from the person's name appears in the target title
  for (const nameWord of nameWords) {
    if (words.includes(nameWord) && nameWord.length > 3) {
      return `"${nameWord}" from ${connection.name} appears in "${targetTitle}"`;
    }
  }
  
  return null;
}
