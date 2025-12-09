// Extract words from a title, removing common articles and normalizing
export function getWords(title) {
  const normalized = title.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  
  const words = normalized.split(' ');
  
  // Filter out common articles and short words
  const stopWords = ['the', 'a', 'an', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for'];
  return words.filter(w => w.length > 2 && !stopWords.includes(w));
}

// Normalize a title for comparison
export function normalizeTitle(title) {
  return title.toLowerCase()
    .replace(/[^\w]/g, '')
    .trim();
}

// Calculate Levenshtein distance between two strings
export function calculateLevenshtein(str1, str2) {
  const matrix = [];
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  
  return matrix[str2.length][str1.length];
}

// Simple phonetic encoding (simplified Soundex-like algorithm)
export function getPhonetic(word) {
  const normalized = word.toLowerCase().replace(/[^a-z]/g, '');
  if (normalized.length === 0) return '';
  
  let code = normalized[0];
  
  const phonetics = {
    'b': '1', 'f': '1', 'p': '1', 'v': '1',
    'c': '2', 'g': '2', 'j': '2', 'k': '2', 'q': '2', 's': '2', 'x': '2', 'z': '2',
    'd': '3', 't': '3',
    'l': '4',
    'm': '5', 'n': '5',
    'r': '6'
  };
  
  for (let i = 1; i < normalized.length; i++) {
    const char = normalized[i];
    const phoneticCode = phonetics[char] || '0';
    
    if (phoneticCode !== '0' && phoneticCode !== code[code.length - 1]) {
      code += phoneticCode;
    }
  }
  
  return code.substring(0, 4).padEnd(4, '0');
}

// Find rhyming words/titles
export function findRhymes(title1, title2) {
  const words1 = getWords(title1);
  const words2 = getWords(title2);
  
  // Check if last words rhyme (improved check: same last 3+ letters with vowel)
  for (const w1 of words1) {
    for (const w2 of words2) {
      if (w1.length > 3 && w2.length > 3 && w1 !== w2) {
        // Check for 3-letter ending match
        const end1 = w1.slice(-3);
        const end2 = w2.slice(-3);
        
        // Must have at least one vowel in the ending
        const hasVowel = /[aeiou]/.test(end1);
        
        if (end1 === end2 && hasVowel) {
          return `${w1} / ${w2}`;
        }
        
        // Check for 4-letter ending match for stronger rhymes
        if (w1.length > 4 && w2.length > 4) {
          const end1Long = w1.slice(-4);
          const end2Long = w2.slice(-4);
          
          if (end1Long === end2Long) {
            return `${w1} / ${w2}`;
          }
        }
      }
    }
  }
  
  return null;
}

// Helper to check if string ends with vowel-consonant pattern
function isVowelConsonant(str) {
  const vowels = 'aeiou';
  if (str.length < 2) return false;
  return vowels.includes(str[0]) && !vowels.includes(str[1]);
}
