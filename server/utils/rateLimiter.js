// Rate limiter for TMDB API
// Limits: 50 requests/second, 20 simultaneous connections

class RateLimiter {
  constructor(maxPerSecond = 50, maxSimultaneous = 20) {
    this.maxPerSecond = maxPerSecond;
    this.maxSimultaneous = maxSimultaneous;
    this.requestTimestamps = [];
    this.activeRequests = 0;
    this.queue = [];
  }

  async acquire() {
    return new Promise((resolve) => {
      const tryAcquire = () => {
        const now = Date.now();
        
        // Clean up old timestamps (older than 1 second)
        this.requestTimestamps = this.requestTimestamps.filter(
          timestamp => now - timestamp < 1000
        );
        
        // Check if we can proceed
        const canProceed = 
          this.requestTimestamps.length < this.maxPerSecond &&
          this.activeRequests < this.maxSimultaneous;
        
        if (canProceed) {
          this.requestTimestamps.push(now);
          this.activeRequests++;
          resolve(() => this.release());
        } else {
          // Calculate wait time
          if (this.requestTimestamps.length >= this.maxPerSecond) {
            const oldestTimestamp = this.requestTimestamps[0];
            const waitTime = 1000 - (now - oldestTimestamp) + 10; // Add 10ms buffer
            setTimeout(tryAcquire, waitTime);
          } else {
            // Max simultaneous reached, retry in 100ms
            setTimeout(tryAcquire, 100);
          }
        }
      };
      
      tryAcquire();
    });
  }

  release() {
    this.activeRequests--;
  }

  async execute(fn) {
    const release = await this.acquire();
    try {
      return await fn();
    } finally {
      release();
    }
  }
}

// Export a singleton instance
export const tmdbRateLimiter = new RateLimiter(45, 18); // Slightly under limits for safety
