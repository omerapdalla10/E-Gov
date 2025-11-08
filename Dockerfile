# Dockerfile
# Build stage
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json package-lock.json ./

# Install dependencies
RUN npm install

# Copy application code
COPY . .

EXPOSE 5173

# Set the command to run
CMD ["npm", "run", "dev"]