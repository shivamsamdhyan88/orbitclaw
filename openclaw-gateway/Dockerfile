FROM node:22-slim

# openclaw has dependencies that may fetch from git
RUN apt-get update \
  && apt-get install -y --no-install-recommends git ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# OpenClaw CLI (includes the Gateway).
RUN npm install -g openclaw@latest

# OpenClaw stores config/workspace under ~/.openclaw
ENV HOME=/root

# Default runtime env (overridden by docker run -e ...)
ENV OPENAI_MODEL=gpt-4.1-mini

# Entrypoint that bootstraps + runs the Gateway.
COPY start.sh /start.sh
COPY start-subst.js /start-subst.js
RUN sed -i 's/\r$//' /start.sh && chmod +x /start.sh
CMD ["sh", "/start.sh"]

