// Owner: Catherine (FR3, NFR2, NFR5)
// Checks a password against the Pwned Passwords range API (k-anonymity).
// Only the first 5 characters of the SHA-1 hash may leave the server.
//
// Contract the rest of the app relies on:
//   isBreached(password) -> Promise<true | false | null>
//   true  = found in breaches
//   false = not found
//   null  = check skipped (API down / timeout) -> caller warns the user, registration continues

async function isBreached(password) { // eslint-disable-line no-unused-vars
  // TODO(Catherine): SHA-1 hash, send prefix to https://api.pwnedpasswords.com/range/{prefix}
  // with a 1s timeout (AbortSignal.timeout) and the 'Add-Padding: true' header,
  // compare suffixes, ignore lines ending in ':0'. Return null on any error.
  return false;
}

module.exports = { isBreached };
