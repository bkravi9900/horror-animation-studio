FROM node:22-alpine

ENV NODE_ENV=production \
    PORT=8080 \
    JOBS_DIR=/tmp/horror-studio-jobs

# Install FFmpeg (with libass for Hindi Devanagari subtitles), librsvg (free 2D SVG cartoon renderer), and Noto Devanagari fonts
RUN apk add --no-cache \
      ffmpeg \
      librsvg \
      rsvg-convert \
      fontconfig \
      font-noto-devanagari \
      font-noto \
      ttf-dejavu \
    && fc-cache -fv

WORKDIR /app

# Install production dependencies first for better layer caching
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi \
    && npm cache clean --force

# Copy application source
COPY server.js video-pipeline.js cartoon-renderer.js ./

# Writable jobs directory + non-root node user
RUN mkdir -p "${JOBS_DIR}" \
    && chown -R node:node /app "${JOBS_DIR}"
USER node

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1 || exit 1

CMD ["node", "server.js"]
