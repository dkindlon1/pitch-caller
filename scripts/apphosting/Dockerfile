# Firebase App Hosting's build, on this machine: its own build tool (@apphosting/adapter-nextjs) in a Linux box, then only
# the files it says to serve, started with the command it wrote (.apphosting/bundle.yaml). build.sh runs this.
FROM node:22-bookworm-slim AS build
WORKDIR /repo
COPY app/dist app/dist
COPY web/package.json web/package-lock.json web/
WORKDIR /repo/web
RUN npm ci --no-audit --no-fund
COPY web .
ARG ADAPTER
RUN mkdir /adapter && cd /adapter && npm init -y > /dev/null && npm i --no-audit --no-fund @apphosting/adapter-nextjs@$ADAPTER
ARG SITE_URL
ENV SITE_URL=$SITE_URL
# as Google's builder does: FRAMEWORK_VERSION is the installed Next.js
RUN FRAMEWORK_VERSION=$(node -p "require('next/package.json').version") NODE_ENV=production /adapter/node_modules/.bin/apphosting-adapter-nextjs-build
RUN cat .apphosting/bundle.yaml && test -f .next/standalone/.next/routes-manifest.json
COPY scripts/apphosting/check_public.mjs /check_public.mjs
RUN node /check_public.mjs /repo/web

FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends socat && rm -rf /var/lib/apt/lists/*
WORKDIR /workspace
COPY --from=build /repo/web/.apphosting .apphosting
COPY --from=build /repo/web/.next/standalone .next/standalone
COPY scripts/apphosting/start.sh /start.sh
# what Cloud Run sets (https://docs.cloud.google.com/run/docs/container-contract)
ENV NODE_ENV=production PORT=8080 HOSTNAME=0.0.0.0 K_SERVICE=pitchiq-local-test
CMD ["sh", "/start.sh"]
