# GridFlex Technical Architecture

The system uses a client-server architecture:

1.  **Frontend**: React application utilizing `react-flow` for the grid diagram and `recharts` for demand analytics.
2.  **Backend**: Node.js/Express server providing real-time synchronization via `socket.io`.
3.  **Simulation Engine**: Server-side time-step controller to update grid states and broadcast to all connected clients.

## Deployment Instructions
1. Install Node.js and npm.
2. In `server/`, run `npm install` and `npm start` to start the backend on port `3001`.
3. In a separate terminal, in `client/`, run `npm install` and `npm run dev` to start the Vite frontend on port `3000`.
