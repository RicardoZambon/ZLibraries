# Builds Storybook and serves it as a static site. See "Storybook in a container" in
# docs/maintainers/releasing.md.
FROM node:24-bookworm AS build
WORKDIR /app
ENV CI=true NX_DAEMON=false NX_NO_CLOUD=true STORYBOOK_DISABLE_TELEMETRY=1
RUN corepack enable

# Dependencies first, so a change to the code reuses this layer.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build-storybook \
  && find dist/storybook/ui-examples -name '*.map' -delete

FROM nginx:1.29-alpine
COPY --from=build /app/dist/storybook/ui-examples /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
