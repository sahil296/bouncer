FROM node:22

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

# Download GeoIP database automatically
RUN mkdir -p data && \
    curl -fsSL "https://download.db-ip.com/free/dbip-country-lite-$(date +%Y-%m).mmdb.gz" \
    | gzip -d > data/dbip-country-lite.mmdb

EXPOSE 3000

CMD ["npm", "start"]