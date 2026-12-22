# Geo data (not committed)

1. Download the free **IP to Country Lite** database in **MMDB** format from https://db-ip.com/db/download/ip-to-country-lite (no sign-up, CC BY 4.0).
2. Unzip it and save it here as `dbip-country-lite.mmdb`.

If the file is missing the app still runs; country lookups return `null`, so the new-country signal never fires.
