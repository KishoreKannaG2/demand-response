# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**GridFlex Demand Response Simulator** — A local demand-response simulator with:
- **Frontend**: React + Vite dashboard (`client/`) with operations and user portals
- **Backend**: Node.js/Express + Socket.IO simulation server (`server/`) with real-time grid state
- **Simulation**: Server-side time-step controller updating grid states every second

## Key Commands

### Development
```bash
# Start backend (port 3001)
cd server && npm install && npm start

# Start frontend (port 3000)
cd client && npm install && npm run dev
```

Open http://localhost:3000 → connects to backend on port 3001.

### Email Notifications (Real SMTP)
Set in `server/.env`:
```env
EMAIL_NOTIFICATIONS=true
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@email.com
SMTP_PASS=your-app-password
```
Without valid creds, emails log as `[EMAIL DISABLED]` with preview URL to Ethereal test account.

## Architecture

### Server (`server/server.js`)
- **Scenario State**: `gridDemand`, `gridSupply`, `solarGen`, `evLoad`, `batteryAvail`, `targetReduction`, `eventDuration`, `rewardRate`
- **Event States**: `IDLE` → `ACTIVE` → `COMPLETED` (controlled via `admin:launch-dr`, `admin:sim-control`)
- **User Model**: 5 auto-generated bot users + real registered users persisted in `server/users.json`
- **User Status Flow**: `NOT_NOTIFIED` → `NOTIFIED` → `ACCEPTED`/`REJECTED` → `ACTIVE` → `COMPLETED`
- **Simulation Tick**: 1-second interval updating loads, exports, energy, rewards; emits `grid-tick`
- **Persistence**: JSON file via `server/db.js` (reads/writes on every user state change)

### Client (`client/src/`)
- **EntryPoint.jsx**: Role selection (Admin Dashboard vs User Portal)
- **App.jsx**: Admin dashboard with Socket.IO connection, grid controls, scenario settings
- **UserPortal.jsx**: Participant registration, email sign-in, event response (Accept/Decline)
- **Components**:
  - `GridDiagram.jsx`: React Flow topology (grid → aggregator → participants)
  - `ParticipantTable.jsx`: Searchable/sortable table with detail modal
  - `DemandSupplyGraph.jsx`: Recharts time-series
  - `CounterSection.jsx`, `DemandResponseSection.jsx`, `ScenarioControls.jsx`

### Socket Events
| Direction | Event | Purpose |
|-----------|-------|---------|
| Server → Client | `init-state` | Full state on connect |
| Server → Client | `grid-tick` | Per-second simulation update |
| Server → Client | `participant-updated` | Single user state change |
| Server → Client | `event-state-changed` | Event launch/complete/reset |
| Server → Client | `scenario-updated` | Scenario param changes |
| Server → Client | `sim-control-changed` | Play/pause/reset |
| Client → Server | `admin:launch-dr` | Start DR event |
| Client → Server | `admin:sim-control` | `{action: 'PLAY'|'PAUSE'|'RESET'}` |
| Client → Server | `admin:update-scenario` | Update scenario params |
| Client → Server | `admin:generate-scenario` | Regenerate bot users |
| Client → Server | `user:register` | Register real user (callback) |
| Client → Server | `user:respond` | `{userId, action: 'ACCEPT'|'REJECT'}` |

## File Structure
```
client/
  src/
    EntryPoint.jsx          # Role selection
    App.jsx                 # Admin dashboard
    UserPortal.jsx          # Participant portal
    Registration.jsx        # Sign-up modal
    components/
      GridDiagram.jsx       # React Flow topology
      ParticipantTable.jsx  # User table with modal
      DemandSupplyGraph.jsx # Recharts time-series
      CounterSection.jsx    # KPI cards
      DemandResponseSection.jsx
      ScenarioControls.jsx  # Scenario sliders
server/
  server.js                 # Express + Socket.IO + simulation
  db.js                     # JSON persistence (users.json)
  users.json                # Persisted user data
  .env / .env.example       # SMTP config
```

## Important Behaviors

1. **Bot vs Real Users**: Bots (`isBot: true`) auto-respond per `participationRate` on event launch. Real users (`isBot: false`) must manually Accept/Decline from User Portal.

2. **Email System**: Uses Nodemailer. Placeholder creds in `.env` trigger Ethereal test account fallback (logs preview URL). Bot emails are skipped (fake `@gridflex.simulator` addresses).

3. **Grid Topology**: 
   - Grid supply → Aggregator → Participants
   - Battery/V2G users export *to* grid (animated arrows up)
   - Demand-response users reduce load (static green arrows down)
   - Only active during simulation run

4. **Reward Calculation**: `estimatedReward = energyShifted(kWh) × rewardRate(₹/kWh)`. Energy accumulates per tick during active response.

5. **Scenario Regeneration**: `admin:generate-scenario` keeps real registered users, replaces only the 5 bots.

## Testing Notes
- No automated test suite exists
- Manual testing: start both servers, open http://localhost:3000, launch event from Admin, respond from User Portal
- Check server console for `[EMAIL SENT]` / `[EMAIL DISABLED]` logs