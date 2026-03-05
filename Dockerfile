FROM ghcr.io/puppeteer/puppeteer:latest

USER root

# Chrome එක ඕනෑම path එකකින් වැඩ කරන්න shortcut එකක් හදනවා
RUN ln -s /usr/bin/google-chrome-stable /usr/bin/google-chrome || true

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# ඇප් එක run කරන විධානය
CMD ["npm", "start"]