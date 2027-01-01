require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const {
  getAllUsers,
  getUserByEmail,
  getUserBySessionToken,
  getPasswordHashByEmail,
  setSessionToken,
  addUser,
  updateUsers,
  deleteUser,
} = require('./db-sqlite');

const app = express();
app.use(cors());
app.use(express.json());

const EMAIL_RESPONSE_SECRET =
  process.env.EMAIL_RESPONSE_SECRET ||
  process.env.APP_SECRET ||
  'gridflex-dev-secret-change-me';

function createEmailResponseToken(userId, eventStart, action) {
  const payload = `${userId}.${eventStart}.${action}`;
  const signature = crypto
    .createHmac('sha256', EMAIL_RESPONSE_SECRET)
    .update(payload)
    .digest('base64url');
  return `${Buffer.from(payload).toString('base64url')}.${signature}`;
}

function verifyEmailResponseToken(token) {
  const [encodedPayload, signature] = String(token || '').split('.');
  if (!encodedPayload || !signature) return null;
  let payload;
  try {
    payload = Buffer.from(encodedPayload, 'base64url').toString('utf8');
  } catch {
    return null;
  }
  const expected = crypto
    .createHmac('sha256', EMAIL_RESPONSE_SECRET)
    .update(payload)
    .digest('base64url');
  if (Buffer.from(signature).length !== Buffer.from(expected).length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  const firstDot = payload.indexOf('.');
  const lastDot = payload.lastIndexOf('.');
  if (firstDot <= 0 || lastDot <= firstDot) return null;
  const userId = payload.slice(0, firstDot);
  const eventStart = payload.slice(firstDot + 1, lastDot);
  const action = payload.slice(lastDot + 1);
  if (!userId || !eventStart || (action !== 'ACCEPT' && action !== 'REJECT')) return null;
  return { userId, eventStart, action };
}

app.get('/api/email-response', (req, res) => {
  const verified = verifyEmailResponseToken(req.query.token);
  if (!verified) {
    res.status(400).send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invalid Link</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8f9fa; }
            .container { text-align: center; padding: 40px; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); max-width: 400px; }
            h2 { color: #ef4444; margin-top: 0; }
            p { color: #6c757d; }
            a { color: #2563eb; text-decoration: none; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Invalid or Expired Link</h2>
            <p>This response link is invalid or has expired.</p>
            <p><a href="/">Return to GridFlex</a></p>
          </div>
        </body>
      </html>
    `);
    return;
  }
  const user = users.find((participant) => participant.id === verified.userId);
  if (!user) {
    res.status(404).send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Account Not Found</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8f9fa; }
            .container { text-align: center; padding: 40px; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); max-width: 400px; }
            h2 { color: #ef4444; margin-top: 0; }
            p { color: #6c757d; }
            a { color: #2563eb; text-decoration: none; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Account Not Found</h2>
            <p>No participant account found for this link.</p>
            <p><a href="/">Return to GridFlex</a></p>
          </div>
        </body>
      </html>
    `);
    return;
  }
  if (
    (eventState.status !== 'ACTIVE' && eventState.status !== 'PAUSED') ||
    eventState.startTime !== verified.eventStart ||
    (user.responseStatus !== 'NOTIFIED' && user.responseStatus !== 'PENDING')
  ) {
    res.status(409).send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Link No Longer Active</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8f9fa; }
            .container { text-align: center; padding: 40px; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); max-width: 400px; }
            h2 { color: #f59e0b; margin-top: 0; }
            p { color: #6c757d; }
            a { color: #2563eb; text-decoration: none; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Link No Longer Active</h2>
            <p>This response link is no longer valid. The event may have ended or you may have already responded.</p>
            <p><a href="/">Return to GridFlex</a></p>
          </div>
        </body>
      </html>
    `);
    return;
  }

  const isAccept = verified.action === 'ACCEPT';
  user.responseStatus = isAccept ? 'ACCEPTED' : 'REJECTED';
  if (isAccept) user.acceptedAt = new Date().toLocaleTimeString();
  addUser(user);
  io.emit('participant-updated', { user, summary: calculateSummary() });

  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:3000').replace(/\/$/, '');
  const portalUrl =
    `${clientUrl}/#/user?email=${encodeURIComponent(user.email)}` +
    `&userId=${encodeURIComponent(user.id)}`;

  // Render a success page that redirects to the portal
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${isAccept ? 'Accepted' : 'Declined'} - GridFlex</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8f9fa; }
          .container { text-align: center; padding: 40px; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); max-width: 400px; }
          .icon { font-size: 48px; margin-bottom: 16px; }
          h2 { margin-top: 0; color: ${isAccept ? '#10b981' : '#ef4444'}; }
          p { color: #6c757d; margin-bottom: 24px; }
          .btn { display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600; }
          .btn:hover { background: #1d4ed8; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon">${isAccept ? '✅' : '❌'}</div>
          <h2>${isAccept ? 'Response Accepted!' : 'Response Declined'}</h2>
          <p>${isAccept
            ? 'Thank you for participating in this demand response event. Your asset will now respond to grid signals.'
            : 'You have declined participation in this event. Your electricity service will not be affected.'}</p>
          <p>Redirecting to your participant portal...</p>
          <a href="${portalUrl}" class="btn">Open Portal</a>
          <script>
            setTimeout(() => { window.location.href = "${portalUrl}"; }, 2000);
          </script>
        </div>
      </body>
    </html>
  `);
});

// Health endpoint for CI integration test
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3001;
const HOST = process.env.PORT ? '0.0.0.0' : '127.0.0.1';

// Master Grid & Scenario State
let scenario = {
  gridDemand: 550, // MW
  gridSupply: 500, // MW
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

// Email Configuration
const EMAIL_PLACEHOLDER_RE = /your-email|example\.com|your-app-password|smtp\.example\.com/i;

function looksLikePlaceholder(value) {
  return !value || EMAIL_PLACEHOLDER_RE.test(String(value));
}

const emailSettings = {
  enabled: process.env.EMAIL_NOTIFICATIONS === 'true',
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  from: process.env.SMTP_FROM || 'GridFlex Demand Response <noreply@simulator.gridflex>',
};

// Create transporter (lazy initialization - only when sending)
let transporter = null;
let transporterInitialized = false;

async function createTestTransporter() {
  // Ethereal test service captures emails instead of delivering them;
  // each captured email can be opened via nodemailer.getTestMessageUrl(info)
  const testAccount = await nodemailer.createTestAccount();
  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: { user: testAccount.user, pass: testAccount.pass },
  });
}

async function getTransporter() {
  if (transporterInitialized) return transporter;
  transporterInitialized = true;

  // If email notification feature is disabled in env, give up
  if (!emailSettings.enabled) {
    console.warn('[EMAIL NOT ENABLED] Set EMAIL_NOTIFICATIONS=true to send emails');
    return null;
  }

  const hasRealCreds =
    !looksLikePlaceholder(emailSettings.auth.user) &&
    !looksLikePlaceholder(emailSettings.auth.pass) &&
    !looksLikePlaceholder(emailSettings.host);

  if (hasRealCreds) {
    try {
      transporter = nodemailer.createTransport(emailSettings);
      console.log(`[EMAIL] SMTP transport configured: ${emailSettings.host}:${emailSettings.port}`);
      return transporter;
    } catch (error) {
      console.error('[EMAIL] Failed to create email transporter:', error.message);
      emailSettings.enabled = false;
      return null;
    }
  }

  // No real SMTP credentials configured: fall back to a Nodemailer Ethereal test
  // account so emails are captured and previewable instead of silently dropped.
  // Captured emails are never delivered to real inboxes; open each one via the
  // preview URL logged after a successful send.
  try {
    transporter = await createTestTransporter();
    console.log('[EMAIL] No SMTP credentials — using Ethereal test account (emails captured, not delivered)');
    return transporter;
  } catch (error) {
    console.error('[EMAIL] Failed to create Ethereal test transporter:', error.message);
    emailSettings.enabled = false;
    return null;
  }
}

async function sendEmailNotification(user, eventName = 'Demand Response') {
  if (!emailSettings.enabled) {
    console.log(`[EMAIL DISABLED - Would send to]: ${user.email} (${user.name})`);
    console.log(`  Subject: GridFlex ${eventName} Event Participation Required`);
    return;
  }

  try {
    const transporter = await getTransporter();
    if (!transporter) {
      console.log(`[EMAIL TRANSPORTER FAILED] Would send to: ${user.email} (${user.name})`);
      return;
    }

    const serverUrl = (
      process.env.SERVER_URL ||
      process.env.RENDER_EXTERNAL_URL ||
      'http://127.0.0.1:3001'
    ).replace(/\/$/, '');
    const acceptToken = createEmailResponseToken(user.id, eventState.startTime, 'ACCEPT');
    const rejectToken = createEmailResponseToken(user.id, eventState.startTime, 'REJECT');
    const acceptUrl = `${serverUrl}/api/email-response?token=${encodeURIComponent(acceptToken)}`;
    const rejectUrl = `${serverUrl}/api/email-response?token=${encodeURIComponent(rejectToken)}`;
    const potentialReward =
      user.requestedReduction *
      (scenario.eventDuration / 3600) *
      scenario.rewardRate;
    const mailOptions = {
      from: emailSettings.from,
      to: user.email,
      subject: `GridFlex ${eventName} Event - Participation Required`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; padding: 20px; }
              .container { max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden; }
              .header { background: linear-gradient(135deg, #2563eb, #1d4ed8); color: white; padding: 24px; text-align: center; }
              .header h1 { margin: 0; font-size: 24px; font-weight: 600; }
              .header p { margin: 8px 0 0 0; opacity: 0.9; }
              .content { padding: 24px; }
              .alert { background: #fff3cd; border-left: 4px solid #ffc107; padding: 12px 16px; margin-bottom: 20px; border-radius: 4px; }
              .alert h3 { margin: 0 0 8px 0; color: #856404; font-size: 16px; }
              .info { background: #f8f9fa; border: 1px solid #dee2e6; padding: 16px; border-radius: 6px; margin-bottom: 20px; }
              .info-item { display: flex; justify-content: space-between; margin-bottom: 8px; }
              .info-label { font-weight: 600; color: #495057; }
              .info-value { color: #212529; }
              .button { display: inline-block; background: #10b981; color: white; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600; margin: 8px 4px; }
              .button-reject { background: #ef4444; }
              .footer { background: #f8f9fa; padding: 16px 24px; text-align: center; font-size: 12px; color: #6c757d; }
              .power-badge { display: inline-block; background: #dbeafe; color: #1d4ed8; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>⚡ GridFlex Demand Response</h1>
                <p>Participate in grid optimization events and earn rewards</p>
              </div>
              <div class="content">
                <div class="alert">
                  <p><strong>An energy optimization event is now in progress in your area!</strong></p>
                </div>

                <p>Your participation helps reduce grid strain and supports reliable electricity delivery for everyone in your community.</p>

                <div class="info">
                  <div class="info-item">
                    <span class="info-label">Participant Name:</span>
                    <span class="info-value">${user.name}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">User ID:</span>
                    <span class="info-value">${user.id}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">Location:</span>
                    <span class="info-value">${user.location}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">Device:</span>
                    <span class="info-value">
                      <span class="power-badge">${user.connectedAsset}</span>
                    </span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">Original Load:</span>
                    <span class="info-value">${user.originalLoad.toFixed(1)} kW</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">Requested Reduction:</span>
                    <span class="info-value">${user.requestedReduction.toFixed(1)} kW</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">Potential Reward:</span>
                    <span class="info-value">Up to ₹${potentialReward.toFixed(2)}</span>
                  </div>
                </div>

                <div style="margin-top: 24px;">
                  <a href="${acceptUrl}" class="button">Accept Response</a>
                  <a href="${rejectUrl}" class="button button-reject">Decline</a>
                </div>
                <p style="font-size: 12px; color: #6c757d; margin-top: 16px;">Acceptance is optional. Declining will not affect your bill.</p>
              </div>
              <div class="footer">
                <p>Thank you for participating in GridFlex energy optimization!</p>
                <p><a href="#" style="color: inherit;">Unsubscribe</a> | Email sent on ${new Date().toLocaleString()}</p>
              </div>
            </div>
          </body>
        </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL SENT] To: ${user.email} (${user.name})`);
    console.log(`  Message ID: ${info.messageId}`);
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`  Preview (Ethereal, not delivered): ${previewUrl}`);
    }
  } catch (error) {
    console.error(`[EMAIL FAILED] To: ${user.email} (${user.name})`, error.message);
  }
}

const LOCATIONS = [
  'Zone 1 - North Substation',
  'Zone 2 - West Ridge',
  'Zone 3 - Cyber City',
  'Zone 4 - Industrial Park',
  'Zone 5 - South Hub'
];

// Appliance/Asset definitions for registration flow
const ASSET_CATEGORIES = {
  'v2g': {
    label: 'V2G (Vehicle-to-Grid)',
    description: 'Electric vehicles that can export power back to the grid',
    icon: 'truck',
    assets: [
      { type: 'v2g', name: 'V2G Fleet Charger', icon: 'truck', defaultCap: 10.0 },
      { type: 'ev', name: 'EV Charger (7.4 kW) - V2G Capable', icon: 'zap', defaultCap: 7.4 },
    ]
  },
  'demand-response': {
    label: 'Demand Response',
    description: 'Appliances that can reduce consumption during peak events',
    icon: 'home',
    assets: [
      { type: 'residential', name: 'Residential Smart AC', icon: 'home', defaultCap: 3.5 },
      { type: 'commercial', name: 'Commercial HVAC System', icon: 'building', defaultCap: 12.0 },
      { type: 'ev', name: 'EV Charger (7.4 kW) - Smart Charging', icon: 'zap', defaultCap: 7.4 },
      { type: 'residential', name: 'Smart Water Heater', icon: 'droplet', defaultCap: 4.5 },
      { type: 'residential', name: 'Pool Pump Controller', icon: 'waves', defaultCap: 2.0 },
      { type: 'commercial', name: 'Industrial Refrigeration', icon: 'snowflake', defaultCap: 15.0 },
      { type: 'residential', name: 'Smart Thermostat', icon: 'thermometer', defaultCap: 3.0 },
    ]
  },
  'solar-battery': {
    label: 'Solar & Battery',
    description: 'Solar generation and battery storage systems',
    icon: 'sun',
    assets: [
      { type: 'solar', name: 'Rooftop Solar Inverter', icon: 'sun', defaultCap: 4.0 },
      { type: 'battery', name: 'Stationary Battery (10 kWh)', icon: 'battery', defaultCap: 5.0 },
      { type: 'solar', name: 'Solar + Battery Hybrid System', icon: 'sun', defaultCap: 8.0 },
    ]
  }
};

// Flatten for backward compatibility
const ASSET_TYPES = Object.values(ASSET_CATEGORIES).flatMap(cat => cat.assets);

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
  'Aditya Deshmukh', 'Pooja Bansal', 'Sanjay Kumar', 'Ritu Reddy', 'Deepak Mehta',
  'Sneha Kulkarni', 'Amitabh Roy', 'Divya Menon', 'Kiran Das', 'Tanya Saxena',
  'Rajesh Pillai', 'Shweta Choudhury', 'Nitin Malhotra', 'Swati Agarwal', 'Varun Ghosh',
  'Bhavna Sen', 'Gaurav Prasad', 'Archana Tripathi', 'Manish Bansal', 'Preeti Nair',
  'Karthik Venkat', 'Ishita Sinha', 'Tarun Mittal', 'Jyoti Mishra', 'Harish Chandra',
  'Simran Kaur', 'Sunil Shetti', 'Vandana Tiwari', 'Ashish Nambiar', 'Sunita Rao',
  'Alok Pandey', 'Monika Shah', 'Rakesh Srivastava', 'Shruti Saxena', 'Abhinav Hegde',
  'Richa Chatterjee', 'Vivek Oberoi', 'Nisha Pillai', 'Manoj Jain', 'Deepali Kaushik'
];

let users = [];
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

function generateUsers(count = 5) {
  const users = [];
  for (let i = 1; i <= count; i++) {
    const assetObj = i <= 5
      ? ASSET_TYPES[i % ASSET_TYPES.length]
      : DEMAND_RESPONSE_ASSETS[(i - 6) % DEMAND_RESPONSE_ASSETS.length];
    const name = NAMES[(i - 1) % NAMES.length] + (i > NAMES.length ? ` ${Math.floor(i / NAMES.length) + 1}` : '');
    const baseline = parseFloat((2.0 + (i % 7) * 1.8 + Math.random() * 0.5).toFixed(1));
    const reqRed = parseFloat(Math.min(baseline * 0.6, 1.5 + (i % 4) * 1.0).toFixed(1));
    // Generate a unique email based on name
    const emailBase = name.toLowerCase().replace(/\s+/g, '.');
    const email = `guest.${emailBase}@gridflex.simulator`;

    users.push({
      id: `USR-${1000 + i}`,
      name: name,
      email: email,
      location: LOCATIONS[i % LOCATIONS.length],
      connectedAsset: assetObj.name,
      assetType: assetObj.type,
      assetCategory: 'v2g', // default category for generated users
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
      isBot: true, // Simulated bot user: responds automatically per participation rate
    });
  }
  return users;
}

// Initialize users from SQLite on startup
function loadUsers() {
  const persisted = getAllUsers();
  if (persisted.length === 0) {
    // First run: generate seed users and persist them
    users = generateUsers(5);
    users.forEach(u => addUser(u));
    console.log(`[DB INIT] Generated and persisted ${users.length} bot users`);
  } else {
    // Rehydrate all persisted users (including bots + real registered users)
    users = persisted;
    // If the grid is idle (fresh start or after RESET), real users must be
    // returned to NOT_NOTIFIED so the demand-response card doesn't show
    // stale requests from a completed event.
    if (eventState.status === 'IDLE') {
      users.forEach(u => {
        if (!u.isBot) {
          u.responseStatus = 'NOT_NOTIFIED';
          u.acceptedAt = null;
        }
      });
      // Persist the corrected statuses
      updateUsers(users);
    }
    console.log(`[DB INIT] Loaded ${users.length} users from database`);
  }
}

// Called once on startup
loadUsers();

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
  socket.on('admin:launch-dr', async () => {
    eventState.status = 'ACTIVE';
    eventState.elapsedTime = 0;
    eventState.startTime = new Date().toISOString();

    // Notify all eligible users and send emails
    for (const user of users) {
      user.responseStatus = 'NOTIFIED';
      // Send email asynchronously. Skip simulated bot accounts: they have
      // fake @gridflex.simulator addresses and respond automatically, so
      // attempting to email them is either noise (Ethereal) or a delivery
      // error (real SMTP).
      if (!user.isBot) sendEmailNotification(user);
    }

    console.log(`\n=== DEMAND RESPONSE EVENT LAUNCHED ===`);
    console.log(`Started: ${new Date().toLocaleString()}`);
    console.log(`Total Participants: ${users.length}`);
    console.log(`Target Reduction: ${scenario.targetReduction} kW`);
    console.log(`Reward Rate: ₹${scenario.rewardRate}/kWh`);
    console.log(`========================================\n`);

    // Auto-simulate BOT user responses based on configured scenario participation rate.
    // Real (registered) users respond manually from their own dashboard via user:respond.
    const botIndices = users
      .map((u, i) => ({ u, i }))
      .filter(({ u }) => u.isBot);
    const acceptCount = Math.round((botIndices.length * scenario.participationRate) / 100);
    const shuffledIndices = botIndices.map(({ i }) => i).sort(() => Math.random() - 0.5);

    // Stagger response times over next 15 seconds, persisting each bot action immediately
    shuffledIndices.forEach((usrIdx, order) => {
      const delay = 500 + order * 150;
      setTimeout(() => {
        if (eventState.status !== 'ACTIVE') return;
        const botUser = users[usrIdx];
        if (order < acceptCount) {
          botUser.responseStatus = 'ACCEPTED';
          botUser.acceptedAt = new Date().toLocaleTimeString();
          // Persist to JSON file
          addUser(botUser);
        } else {
          botUser.responseStatus = 'REJECTED';
          // Persist to JSON file
          addUser(botUser);
        }
        io.emit('participant-updated', { user: botUser, summary: calculateSummary() });
      }, delay);
    });

    io.emit('event-state-changed', { eventState, users, summary: calculateSummary() });
  });

  // User Registration - adds a real (non-bot) participant with their email
  socket.on('user:register', async (userData, callback) => {
    const name = String(userData?.name || '').trim();
    const email = String(userData?.email || '').trim().toLowerCase();
    const password = String(userData?.password || '');

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
      const err = { error: 'Valid name, email, and an 8-character password are required' };
      if (typeof callback === 'function') callback(err);
      return;
    }
    if (users.some(u => u.email === email)) {
      const err = { error: 'An account with this email already exists' };
      if (typeof callback === 'function') callback(err);
      return;
    }

    const maxId = users.reduce((max, u) => {
      const n = parseInt(String(u.id).replace('USR-', ''), 10);
      return Number.isFinite(n) ? Math.max(max, n) : max;
    }, 1000);
    const baseline = parseFloat((2.5 + Math.random() * 3).toFixed(1));

    // Use user-selected appliance if provided, otherwise round-robin default
    let assetObj;
    let assetCategory;
    if (userData?.assetName && userData?.assetType && userData?.assetCategory) {
      // Find the matching asset in our categories
      assetObj = ASSET_TYPES.find(a => a.name === userData.assetName && a.type === userData.assetType);
      assetCategory = userData.assetCategory;
      // Fallback if not found
      if (!assetObj) {
        assetObj = ASSET_TYPES[users.length % ASSET_TYPES.length];
        assetCategory = 'demand-response';
        if (assetObj.type === 'v2g' || assetObj.type === 'ev') assetCategory = 'v2g';
        else if (assetObj.type === 'solar' || assetObj.type === 'battery') assetCategory = 'solar-battery';
      }
    } else {
      // Round-robin default
      const assetObjDefault = ASSET_TYPES[users.length % ASSET_TYPES.length];
      let assetCategoryDefault = 'demand-response';
      if (assetObjDefault.type === 'v2g' || assetObjDefault.type === 'ev') assetCategoryDefault = 'v2g';
      else if (assetObjDefault.type === 'solar' || assetObjDefault.type === 'battery') assetCategoryDefault = 'solar-battery';
      assetObj = assetObjDefault;
      assetCategory = assetCategoryDefault;
    }

    let passwordHash;
    try {
      passwordHash = await bcrypt.hash(password, 12);
    } catch (error) {
      console.error('[USER REGISTER] Password hashing failed:', error);
      if (typeof callback === 'function') callback({ error: 'Unable to create account securely' });
      return;
    }
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const newUser = {
      id: `USR-${maxId + 1}`,
      name,
      email,
      location: LOCATIONS[users.length % LOCATIONS.length],
      connectedAsset: assetObj.name,
      assetType: assetObj.type,
      assetCategory,
      canExportToGrid: assetObj.type === 'v2g' || assetObj.type === 'battery',
      requestedReduction: parseFloat((baseline * 0.4).toFixed(1)),
      responseStatus: 'NOT_NOTIFIED',
      acceptedAt: null,
      originalLoad: baseline,
      currentLoad: baseline,
      actualReduction: 0.0,
      exportPower: 0.0,
      energyShifted: 0.0,
      estimatedReward: 0.0,
      ramping: false,
      isBot: false, // Real user: responds manually from the user dashboard
    };
    users.push(newUser);
    addUser({ ...newUser, passwordHash });
    setSessionToken(newUser.id, sessionToken);
    socket.authUserId = newUser.id;
    if (typeof callback === 'function') callback({ user: newUser, sessionToken });
    io.emit('participant-added', { user: newUser, summary: calculateSummary() });
    io.emit('participant-updated', { user: newUser, summary: calculateSummary() });
    console.log(`[USER REGISTERED] ${newUser.name} <${newUser.email}> as ${newUser.id}`);
  });

  // User Sign In - verifies a password and binds this socket to the account
  socket.on('user:sign-in', async ({ email: rawEmail, password: rawPassword }, callback) => {
    const email = String(rawEmail || '').trim().toLowerCase();
    const password = String(rawPassword || '');
    const user = getUserByEmail(email);
    const passwordHash = getPasswordHashByEmail(email);
    let passwordMatches = false;
    if (user && passwordHash) {
      try {
        passwordMatches = await bcrypt.compare(password, passwordHash);
      } catch (error) {
        console.error('[USER SIGN-IN] Password verification failed:', error);
        if (typeof callback === 'function') callback({ error: 'Unable to verify password' });
        return;
      }
    }
    if (!user || !passwordHash || !passwordMatches) {
      const error = !user
        ? 'No account exists with this email'
        : !passwordHash
          ? 'This existing account has no password. Ask an admin to delete it, then register again.'
          : 'Email or password is incorrect';
      if (typeof callback === 'function') callback({ error });
      return;
    }
    socket.authUserId = user.id;
    const sessionToken = crypto.randomBytes(32).toString('hex');
    setSessionToken(user.id, sessionToken);
    if (typeof callback === 'function') callback({ user, sessionToken });
  });

  socket.on('user:restore-session', ({ sessionToken }, callback) => {
    const user = getUserBySessionToken(String(sessionToken || ''));
    if (!user) {
      if (typeof callback === 'function') callback({ error: 'Session expired' });
      return;
    }
    socket.authUserId = user.id;
    if (typeof callback === 'function') callback({ user });
  });

  socket.on('user:sign-out', ({ sessionToken }) => {
    const user = getUserBySessionToken(String(sessionToken || ''));
    if (user) setSessionToken(user.id, null);
    socket.authUserId = null;
  });

  // User Interactive Respond
  socket.on('user:respond', ({ userId, action }) => {
    if (socket.authUserId !== userId) return;
    const user = users.find(u => u.id === userId);
    if (user) {
      if (action === 'ACCEPT') {
        user.responseStatus = 'ACCEPTED';
        user.acceptedAt = new Date().toLocaleTimeString();
        // Send confirmation email
        // Confirmation email disabled to avoid duplicate notifications
      } else if (action === 'REJECT') {
        user.responseStatus = 'REJECTED';
      }
      // Persist response to SQLite so it survives server restarts
      addUser(user);
      io.emit('participant-updated', { user, summary: calculateSummary() });
    }
  });

  socket.on('admin:delete-user', (userId, callback) => {
    const index = users.findIndex((user) => user.id === userId && !user.isBot);
    if (index === -1) {
      if (typeof callback === 'function') callback({ error: 'Real user not found' });
      return;
    }
    const [removedUser] = users.splice(index, 1);
    deleteUser(removedUser.id);
    io.emit('participant-deleted', { userId: removedUser.id, summary: calculateSummary() });
    if (typeof callback === 'function') callback({ success: true });
  });

  // Scenario Controls
  socket.on('admin:update-scenario', (newScenario) => {
    const merged = { ...scenario, ...newScenario };
    // Demand response only makes sense when demand >= supply (tight grid).
    // If admin sets supply > demand, warn but allow (simulation still runs).
    if (merged.gridSupply >= merged.gridDemand) {
      console.warn(`[SCENARIO] Warning: gridSupply (${merged.gridSupply} MW) >= gridDemand (${merged.gridDemand} MW) — no supply deficit to mitigate.`);
    }
    scenario = merged;
    // Recalculate requested reductions
    users.forEach(u => {
      u.requestedReduction = parseFloat((u.originalLoad * 0.4).toFixed(1));
    });
    io.emit('scenario-updated', { scenario, summary: calculateSummary() });
  });

  socket.on('admin:generate-scenario', () => {
    eventState = { status: 'IDLE', elapsedTime: 0, startTime: null };
    // Regenerate the 5 simulated bot users; keep real registered users in the system
    const realUsers = users.filter(u => !u.isBot);
    users = [...generateUsers(5), ...realUsers];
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
      // Persist reset state to SQLite
      updateUsers(users);
    }
    io.emit('sim-control-changed', { simulationControl, eventState, users, summary: calculateSummary() });
  });
});

server.listen(PORT, HOST, () => {
  const displayHost = HOST === '0.0.0.0' ? '0.0.0.0' : 'localhost';
  console.log(`\n${'='.repeat(56)}`);
  console.log(`⚡ GridFlex Backend running at http://${displayHost}:${PORT}`);
  console.log(`📊 WebSocket: ws://${displayHost}:${PORT}`);
  console.log(`${'='.repeat(56)}`);
  if (users.length === 0) {
    console.log(`⚠️  WARNING: No users loaded. Server will generate 5 demo bot users.`);
  } else {
    console.log(`👥 Registered Users: ${users.length}`);
  }
  if (emailSettings.enabled) {
    console.log(`📧 Email Notifications: ENABLED`);
    console.log(`   • SMTP: ${emailSettings.host}:${emailSettings.port}`);
    console.log(`   • From: ${emailSettings.from}`);
  } else {
    console.log(`📧 Email Notifications: DISABLED (Set EMAIL_NOTIFICATIONS=true and provide real SMTP credentials)`);
  }
  console.log(`💾 User persistence: SQLite database (${process.env.DB_PATH || './users.db'})`);
  console.log(`${'='.repeat(56)}\n`);
});
