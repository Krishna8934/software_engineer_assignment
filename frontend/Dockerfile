FROM node:20-alpine

WORKDIR /workspace

COPY package.json .
RUN npm install

COPY . .

# Run build step
RUN npm run build

EXPOSE 3000

CMD ["npm", "run", "start"]
