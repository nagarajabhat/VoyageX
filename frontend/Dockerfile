FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Add a proxy to the package.json to forward API requests
# "proxy": "http://voyagex-server:5001"

EXPOSE 3000

CMD ["npm", "start"]