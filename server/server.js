const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = 3001;

// Master Grid & Scenario State
let scenario = {
  gridDemand: 500, // MW
  gridSupply: 600, // MW
  solarGen: 85, // MW
  evLoad: 45, // MW
  batteryAvail: 30, // MW
  userCount: 10,
  participationRate: 65, // %
  targetReduction: 150, // kW
  eventDuration: 300, // seconds (5 mins)
  rewardRate: 15, // ₹ / kWh
};

let eventState = {
  status: 'IDLE', // 'IDLE', 'ACTIVE', 'PAUSED', 'COMPLETED'
  elapsedTime: 0, // seconds
  startTime: null,
};

let simulationControl = {
  isRunning: true
};

const LOCATIONS = ['Zone 1 - North Substation', 'Zone 2 - West Ridge', 'Zone 3 - Cyber City', 'Zone 4 - Industrial Park', 'Zone 5 - South Hub'];
const ASSET_TYPES = [
  { type: 'residential', name: 'Residential Smart AC', icon: 'home', defaultCap: 3.5 },
  { type: 'ev', name: 'EV Charger (7.4 kW)', icon: 'zap', defaultCap: 7.4 },
  { type: 'battery', name: 'Stationary Battery (10 kWh)', icon: 'battery', defaultCap: 5.0 },
  { type: 'commercial', name: 'Commercial HVAC System', icon: 'building', defaultCap: 12.0 },
  { type: 'v2g', name: 'V2G Fleet Charger', icon: 'truck', defaultCap: 10.0 },
  { type: 'solar', name: 'Rooftop Solar Inverter', icon: 'sun', defaultCap: 4.0 }
];
const DEMAND_RESPONSE_ASSETS = [
  ASSET_TYPES[0],
  ASSET_TYPES[1],
  ASSET_TYPES[3],
  ASSET_TYPES[0],
  ASSET_TYPES[3],
];

const NAMES = [
  'Aarav Sharma', 'Priya Patel', 'Rahul Verma', 'Ananya Iyer', 'Vikram Singh',
  'Meera Nair', 'Rohan Gupta', 'Kavya Joshi', 'Siddharth Rao', 'Neha Kapoor',
  'Aditya Deshmukh', 'Pooja Bhat', 'Sanjay Kumar', 'Ritu Reddy', 'Deepak Mehta',
  'Sneha Kulkarni', 'Amitabh Roy', 'Divya Menon', 'Kiran Das', 'Tanya Saxena',
  'Rajesh Pillai', 'Shweta Choudhury', 'Nitin Malhotra', 'Swati Agarwal', 'Varun Ghosh',
  'Bhavna Sen', 'Gaurav Prasad', 'Archana Tripathi', 'Manish Bansal', 'Preeti Nair',
  'Karthik Venkat', 'Ishita Sinha', 'Tarun Mittal', 'Jyoti Mishra', 'Harish Chandra',
  'Simran Kaur', 'Sunil Shetti', 'Vandana Tiwari', 'Ashish Nambiar', 'Sunita Rao',
  'Alok Pandey', 'Monika Shah', 'Rakesh Srivastava', 'Shruti Saxena', 'Abhinav Hegde',
  'Richa Chatterjee', 'Vivek Oberoi', 'Nisha Pillai', 'Manoj Jain', 'Deepali Kaushik'
];

function generateUsers(count = 10) {
  const users = [];
  for (let i = 1; i <= count; i++) {
    const assetObj = i <= 5
      ? ASSET_TYPES[i % ASSET_TYPES.length]
      : DEMAND_RESPONSE_ASSETS[(i - 6) % DEMAND_RESPONSE_ASSETS.length];
    const name = NAMES[(i - 1) % NAMES.length] + (i > NAMES.length ? ` ${Math.floor(i / NAMES.length) + 1}` : '');
    const baseline = parseFloat((2.0 + (i % 7) * 1.8 + Math.random() * 0.5).toFixed(1));
    const reqRed = parseFloat(Math.min(baseline * 0.6, 1.5 + (i % 4) * 1.0).toFixed(1));

    users.push({
      id: `USR-${1000 + i}`,
      name: name,
      location: LOCATIONS[i % LOCATIONS.length],
      connectedAsset: assetObj.name,
      assetType: assetObj.type,
      canExportToGrid: i === 2 || i === 4,
      requestedReduction: reqRed, // kW
      responseStatus: 'NOT_NOTIFIED', // NOT_NOTIFIED, NOTIFIED, PENDING, ACCEPTED, REJECTED, ACTIVE, COMPLETED
      acceptedAt: null,
      originalLoad: baseline, // kW
      currentLoad: baseline, // kW
      actualReduction: 0.0, // kW
      exportPower: 0.0, // kW
      energyShifted: 0.0, // kWh
      estimatedReward: 0.0, // ₹
      ramping: false,
    });
  }
  return users;
}

let users = generateUsers(10);
let graphHistory = [];

function initGraphHistory() {
  const now = new Date();
  graphHistory = [];
  for (let i = 10; i >= 0; i--) {
    const t = new Date(now.getTime() - i * 5000);
    const timeStr = t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    graphHistory.push({
      time: timeStr,
      baselineDemand: scenario.gridDemand,
      currentDemand: scenario.gridDemand,
      availableSupply: scenario.gridSupply,
      demandAfterDR: scenario.gridDemand,
      batteryContribution: 0,
      v2gContribution: 0
    });
  }
}

initGraphHistory();

function calculateSummary() {
  const totalEligible = users.length;
  const notified = users.filter(u => u.responseStatus !== 'NOT_NOTIFIED').length;
  const accepted = users.filter(u => u.responseStatus === 'ACCEPTED' || u.responseStatus === 'ACTIVE' || u.responseStatus === 'COMPLETED').length;
  const rejected = users.filter(u => u.responseStatus === 'REJECTED').length;
  const pending = users.filter(u => u.responseStatus === 'NOTIFIED' || u.responseStatus === 'PENDING').length;
  const active = users.filter(u => u.responseStatus === 'ACTIVE' || u.responseStatus === 'ACCEPTED').length;
  const completed = users.filter(u => u.responseStatus === 'COMPLETED').length;

  const totalRequestedReduction = users.reduce((acc, u) => acc + (u.responseStatus !== 'NOT_NOTIFIED' ? u.requestedReduction : 0), 0);
  const totalAcceptedFlexibility = users
    .filter(u => u.responseStatus === 'ACCEPTED' || u.responseStatus === 'ACTIVE' || u.responseStatus === 'COMPLETED')
    .reduce((acc, u) => acc + u.requestedReduction, 0);

  const demandResponseUsers = users.filter(u => !u.canExportToGrid);
  const actualAchievedReduction = demandResponseUsers.reduce((acc, u) => acc + u.actualReduction, 0);
  const acceptedDemandResponse = demandResponseUsers
    .filter(u => u.responseStatus === 'ACCEPTED' || u.responseStatus === 'ACTIVE' || u.responseStatus === 'COMPLETED')
    .reduce((acc, u) => acc + u.requestedReduction, 0);
  const targetkW = scenario.targetReduction;
  const remainingTarget = Math.max(0, targetkW - actualAchievedReduction);

  // Calculate grid metrics in MW
  const drReductionMW = actualAchievedReduction / 1000;

  // Storage and vehicle exports are supply, not reductions in customer load.
  const batteryDischargeMW = users
    .filter(u => u.canExportToGrid && u.assetType === 'battery')
    .reduce((acc, u) => acc + u.exportPower, 0) / 1000;

  const v2gExportMW = users
    .filter(u => u.canExportToGrid && u.assetType === 'v2g')
    .reduce((acc, u) => acc + u.exportPower, 0) / 1000;

  const currentDemandMW = scenario.gridDemand - drReductionMW;
  const demandAfterDRMW = scenario.gridDemand - (acceptedDemandResponse / 1000);

  return {
    totalEligible,
    notified,
    accepted,
    rejected,
    pending,
    active,
    completed,
    totalRequestedReduction: parseFloat(totalRequestedReduction.toFixed(1)),
    totalAcceptedFlexibility: parseFloat(totalAcceptedFlexibility.toFixed(1)),
    actualAchievedReduction: parseFloat(actualAchievedReduction.toFixed(1)),
    remainingTarget: parseFloat(remainingTarget.toFixed(1)),
    currentDemandMW: parseFloat(currentDemandMW.toFixed(2)),
    demandAfterDRMW: parseFloat(demandAfterDRMW.toFixed(2)),
    batteryDischargeMW: parseFloat(batteryDischargeMW.toFixed(2)),
    v2gExportMW: parseFloat(v2gExportMW.toFixed(2)),
  };
}

// Server Tick Engine (1-second step)
setInterval(() => {
  if (!simulationControl.isRunning) return;

  if (eventState.status === 'ACTIVE') {
    eventState.elapsedTime += 1;
    if (eventState.elapsedTime >= scenario.eventDuration) {
      eventState.status = 'COMPLETED';
      users.forEach(u => {
        if (u.responseStatus === 'ACCEPTED' || u.responseStatus === 'ACTIVE') {
          u.responseStatus = 'COMPLETED';
        }
      });
    }
  }

  // Update physical asset ramp & energy calculations
  let changes = false;
  const elapsedHours = 1 / 3600; // 1 second in hours

  users.forEach(u => {
    if (u.responseStatus === 'ACCEPTED' || u.responseStatus === 'ACTIVE') {
      u.responseStatus = eventState.status === 'COMPLETED' ? 'COMPLETED' : 'ACTIVE';
      if (u.canExportToGrid) {
        u.currentLoad = u.originalLoad;
        u.actualReduction = 0;
        u.exportPower = Math.min(u.requestedReduction, u.exportPower + 0.5);
      } else {
        const targetLoad = u.originalLoad - u.requestedReduction;
        if (u.currentLoad > targetLoad) {
          // Ramp down by 0.5 kW/s until target reached
          u.currentLoad = Math.max(targetLoad, u.currentLoad - 0.5);
          changes = true;
        }
        u.actualReduction = parseFloat((u.originalLoad - u.currentLoad).toFixed(2));
        u.exportPower = 0;
      }
      const deliveredFlexibility = u.canExportToGrid ? u.exportPower : u.actualReduction;
      u.energyShifted = parseFloat((u.energyShifted + deliveredFlexibility * elapsedHours).toFixed(4));
      u.estimatedReward = parseFloat((u.energyShifted * scenario.rewardRate).toFixed(2));
    } else {
      u.currentLoad = u.originalLoad;
      u.actualReduction = 0;
      u.exportPower = 0;
    }
  });

  const summary = calculateSummary();

  // Push time-series history every tick
  const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const newPoint = {
    time: nowStr,
    baselineDemand: scenario.gridDemand,
    currentDemand: summary.currentDemandMW,
    availableSupply: scenario.gridSupply,
    demandAfterDR: summary.demandAfterDRMW,
    batteryContribution: summary.batteryDischargeMW,
    v2gContribution: summary.v2gExportMW,
  };

  graphHistory.push(newPoint);
  if (graphHistory.length > 30) graphHistory.shift();

  io.emit('grid-tick', {
    eventState,
    summary,
    graphHistory,
    usersSample: users.slice(0, 100) // full participant list
  });
}, 1000);

// Socket Connections & Events
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Send full initial state
  socket.emit('init-state', {
    scenario,
    eventState,
    simulationControl,
    users,
    summary: calculateSummary(),
    graphHistory
  });

  // Admin Launch DR Event
  socket.on('admin:launch-dr', () => {
    eventState.status = 'ACTIVE';
    eventState.elapsedTime = 0;
    eventState.startTime = new Date().toISOString();

    // Notify all eligible users
    users.forEach(u => {
      u.responseStatus = 'NOTIFIED';
    });

    // Auto-simulate user responses based on configured scenario participation rate
    const acceptCount = Math.round((users.length * scenario.participationRate) / 100);
    const shuffledIndices = users.map((_, i) => i).sort(() => Math.random() - 0.5);

    // Stagger response times over next 15 seconds
    shuffledIndices.forEach((usrIdx, order) => {
      setTimeout(() => {
        if (eventState.status !== 'ACTIVE') return;
        if (order < acceptCount) {
          users[usrIdx].responseStatus = 'ACCEPTED';
          users[usrIdx].acceptedAt = new Date().toLocaleTimeString();
        } else {
          users[usrIdx].responseStatus = 'REJECTED';
        }
        io.emit('participant-updated', { user: users[usrIdx], summary: calculateSummary() });
      }, 500 + order * 150);
    });

    io.emit('event-state-changed', { eventState, users, summary: calculateSummary() });
  });

  // User Interactive Respond
  socket.on('user:respond', ({ userId, action }) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      if (action === 'ACCEPT') {
        user.responseStatus = 'ACCEPTED';
        user.acceptedAt = new Date().toLocaleTimeString();
      } else if (action === 'REJECT') {
        user.responseStatus = 'REJECTED';
      }
      io.emit('participant-updated', { user, summary: calculateSummary() });
    }
  });

  // Scenario Controls
  socket.on('admin:update-scenario', (newScenario) => {
    scenario = { ...scenario, ...newScenario };
    // Recalculate requested reductions
    users.forEach(u => {
      u.requestedReduction = parseFloat((u.originalLoad * 0.4).toFixed(1));
    });
    io.emit('scenario-updated', { scenario, summary: calculateSummary() });
  });

  socket.on('admin:generate-scenario', () => {
    eventState = { status: 'IDLE', elapsedTime: 0, startTime: null };
    users = generateUsers(10);
    initGraphHistory();
    io.emit('init-state', {
      scenario,
      eventState,
      simulationControl,
      users,
      summary: calculateSummary(),
      graphHistory
    });
  });

  socket.on('admin:sim-control', ({ action }) => {
    if (action === 'PLAY') simulationControl.isRunning = true;
    if (action === 'PAUSE') simulationControl.isRunning = false;
    if (action === 'RESET') {
      simulationControl.isRunning = true;
      eventState = { status: 'IDLE', elapsedTime: 0, startTime: null };
      users.forEach(u => {
        u.responseStatus = 'NOT_NOTIFIED';
        u.acceptedAt = null;
        u.currentLoad = u.originalLoad;
        u.actualReduction = 0;
        u.exportPower = 0;
        u.energyShifted = 0;
        u.estimatedReward = 0;
      });
    }
    io.emit('sim-control-changed', { simulationControl, eventState, users, summary: calculateSummary() });
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`GridFlex Backend running at http://localhost:${PORT}`);
});
