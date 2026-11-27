FROM node:22-bookworm-slim
# Install yt-dlp from PyPI in a venv instead of downloading a moving release
# from GitHub during npm postinstall. Versions are intentionally pinned.
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv ffmpeg ca-certificates \
    && python3 -m venv /opt/ytdlp \
    && /opt/ytdlp/bin/pip install --no-cache-dir 'yt-dlp[default,pin]==2026.11.23' \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN YOUTUBE_DL_SKIP_DOWNLOAD=1 npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY . .
ENV NODE_ENV=production DATA_DIR=/data YTDLP_PATH=/opt/ytdlp/bin/yt-dlp
EXPOSE 3000
CMD ["npm", "start"]
