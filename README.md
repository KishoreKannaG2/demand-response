# GridFlex Demand Response Simulator

GridFlex is a local demand-response simulator with a React operations dashboard and a Node.js/Socket.IO simulation server.

## Requirements

- Node.js and npm

## Run locally

Start the backend in one terminal:

```sh
cd server
npm install
npm start
```

Start the frontend in another terminal:

```sh
cd client
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The client connects to the backend on port `3001`.

## Project structure

- `client/`: React, Vite, React Flow, and Recharts dashboard
- `server/`: Express and Socket.IO simulation server
