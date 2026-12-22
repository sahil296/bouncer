const fs = require('fs');
const path = require('path');
const maxmind = require('maxmind');
const env = require('../config/env');

let reader = null;

async function init() {
  const file = path.resolve(env.geoDbPath);
  if (!fs.existsSync(file)) {
    console.warn(`[geo] ${env.geoDbPath} not found; country lookups return null (see data/README.md)`);
    return;
  }
  reader = await maxmind.open(file);
  console.log('[geo] DB-IP Lite loaded');
}

// Returns an ISO country code like "AU", or null.
function country(ip) {
  if (!reader || !ip || !maxmind.validate(ip)) return null;
  const rec = reader.get(ip);
  return (rec && rec.country && rec.country.iso_code) || null;
}

module.exports = { init, country };
