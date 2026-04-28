// src/utils/rateLimiter.js
// Bottleneck rate limiter — enforces the banking API's 50 req/sec limit.
//
// How it works (token bucket):
//   - A "reservoir" of 50 tokens is refilled every 1000ms (1 second).
//   - Each outbound API call consumes 1 token.
//   - If no tokens are available, the call is queued and waits automatically.
//   - This means we never exceed 50 calls/second, and we never drop requests.

import Bottleneck from 'bottleneck';

const rateLimiter = new Bottleneck({
  reservoir:              50,    // start with 50 available tokens
  reservoirRefreshAmount: 50,    // refill 50 tokens on each interval
  reservoirRefreshInterval: 1000, // refill every 1 second (1000ms)
  maxConcurrent: 50,             // allow up to 50 parallel requests
  minTime: 20,                   // minimum 20ms between each request (1000ms / 50 = 20ms)
});

export default rateLimiter;
