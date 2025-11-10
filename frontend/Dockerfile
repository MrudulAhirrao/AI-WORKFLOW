# frontend/Dockerfile

FROM node:20-alpine

WORKDIR /app

# Copy package.json and install dependencies
# This is done first to leverage Docker's cache
COPY package.json .
# COPY package-lock.json .
RUN npm install

# Copy the rest of the app's source code
COPY . .

# Expose Vite's default port
EXPOSE 5173

# Run the dev server and make it accessible outside the container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]