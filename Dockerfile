# Stage 1: Build the client
FROM alpine:latest AS client-builder
RUN apk add --no-cache nodejs npm

# Set working directory to client folder
WORKDIR /app/client

# Copy package files and install dependencies (including devDependencies for build)
COPY client/package*.json ./
RUN npm install --legacy-peer-deps

# Copy source and build production assets
COPY client/ ./
RUN npm run prod

# Stage 2: Production server
FROM alpine:latest
RUN apk add --no-cache nodejs npm

# Set working directory to app root
WORKDIR /app

# Copy root package files and install only production dependencies
COPY package*.json ./
RUN npm install --omit=dev

# Copy server application files
COPY server/ ./server/

# Copy built client assets from the previous stage
COPY --from=client-builder /app/client/dist ./client/dist

# Expose the application port
EXPOSE 8095

# Set production environment
ENV NODE_ENV=production

# Run the server
CMD ["npm", "start"]
