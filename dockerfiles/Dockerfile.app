FROM node:23.11.0-alpine3.20

# Install dependencies
RUN apk add --no-cache python3 make g++ py3-pip
RUN apk add py3-setuptools
RUN corepack enable

# COPY ./package.json yarn.lock ./app/
# COPY ./packages/webapp/package.json ./app/packages/webapp/
# COPY ./packages/prisma/package.json ./app/packages/prisma/
# COPY ./packages/solr-client/package.json ./app/packages/solr-client/

COPY . /app
WORKDIR /app

RUN yarn --inline-builds

# # Copy the rest of the code
# COPY ./packages/webapp ./app/packages/webapp
# COPY ./packages/prisma ./app/packages/prisma
# COPY ./packages/solr-client ./app/packages/solr-client

RUN yarn workspace @charles-explorer/prisma generate
RUN yarn workspace @charles-explorer/webapp build
WORKDIR /app

CMD ["yarn", "workspace", "@charles-explorer/webapp", "start"]
