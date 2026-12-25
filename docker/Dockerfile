# The live instance: the API with the built web app. The version of Node is the one of .nvmrc.
FROM node:26.15.1-slim AS build

WORKDIR /docket
ENV CI=true
COPY package.json ./
RUN npm install --global "$(node --print 'require("./package.json").packageManager')"
COPY . .
RUN pnpm install --frozen-lockfile --filter '@docket/api...' --filter '@docket/web...'
# The build makes the API once to write openapi.json. It connects to nothing.
RUN DATABASE_URL=postgres://placeholder@localhost/placeholder \
  pnpm --filter '@docket/api...' --filter '@docket/web...' run build
RUN pnpm --filter @docket/api deploy --legacy --prod /deployed

FROM node:26.15.1-slim

WORKDIR /docket/apps/api
ENV NODE_ENV=production
COPY --from=build /deployed/package.json ./
COPY --from=build /deployed/node_modules ./node_modules
COPY --from=build /docket/apps/api/dist ./dist
COPY --from=build /docket/apps/api/fixtures ./fixtures
COPY --from=build /docket/apps/web/dist ../web/dist
USER node
CMD ["node", "dist/main.js"]
