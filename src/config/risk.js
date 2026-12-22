// NFR6: every risk weight and threshold lives here and nowhere else.
// Bands: score < challenge => allow, challenge..block-1 => TOTP code, >= block => block.
module.exports = {
  weights: {
    newDevice: 30,
    newCountry: 30,
    recentFailures: 20,
    breachedPassword: 25,
  },
  thresholds: {
    challenge: 30,
    block: 80,
  },
  recentFailures: {
    count: 3,
    windowMin: 15,
  },
  totp: {
    maxAttempts: 5,
  },
};
