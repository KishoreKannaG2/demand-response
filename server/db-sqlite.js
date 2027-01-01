const Database = require('better-sqlite3');
const path = require('path');

// Persistence file – lives next to server.js (or overwrite via DB_PATH env var)
const dbPath = process.env.DB_PATH || path.resolve(__dirname, 'users.db');

const db = new Database(dbPath);

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');

// Initialize schema
function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      location TEXT NOT NULL,
      connectedAsset TEXT NOT NULL,
      assetType TEXT NOT NULL,
      assetCategory TEXT NOT NULL, -- 'v2g' | 'demand-response' | 'solar-battery'
      canExportToGrid INTEGER NOT NULL DEFAULT 0,
      requestedReduction REAL NOT NULL,
      responseStatus TEXT NOT NULL DEFAULT 'NOT_NOTIFIED',
      acceptedAt TEXT,
      originalLoad REAL NOT NULL,
      currentLoad REAL NOT NULL,
      actualReduction REAL NOT NULL DEFAULT 0,
      exportPower REAL NOT NULL DEFAULT 0,
      energyShifted REAL NOT NULL DEFAULT 0,
      estimatedReward REAL NOT NULL DEFAULT 0,
      ramping INTEGER NOT NULL DEFAULT 0,
      isBot INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_assetType ON users(assetType);
    CREATE INDEX IF NOT EXISTS idx_users_responseStatus ON users(responseStatus);
    CREATE INDEX IF NOT EXISTS idx_users_isBot ON users(isBot);
  `);
  const columns = db.prepare("PRAGMA table_info(users)").all();
  if (!columns.some((column) => column.name === 'passwordHash')) {
    db.exec('ALTER TABLE users ADD COLUMN passwordHash TEXT');
  }
  if (!columns.some((column) => column.name === 'sessionToken')) {
    db.exec('ALTER TABLE users ADD COLUMN sessionToken TEXT');
  }
}

initSchema();

// Prepared statements for performance
const stmtGetAll = db.prepare('SELECT * FROM users ORDER BY createdAt DESC');
const stmtGetById = db.prepare('SELECT * FROM users WHERE id = ?');
const stmtGetByEmail = db.prepare('SELECT * FROM users WHERE email = ?');
const stmtGetBySessionToken = db.prepare('SELECT * FROM users WHERE sessionToken = ?');
const stmtGetPasswordHashByEmail = db.prepare('SELECT passwordHash FROM users WHERE email = ?');
const stmtSetSessionToken = db.prepare('UPDATE users SET sessionToken = ?, updatedAt = datetime(\'now\') WHERE id = ?');
const stmtInsert = db.prepare(`
  INSERT INTO users (
    id, name, email, passwordHash, location, connectedAsset, assetType, assetCategory,
    canExportToGrid, requestedReduction, responseStatus, acceptedAt,
    originalLoad, currentLoad, actualReduction, exportPower,
    energyShifted, estimatedReward, ramping, isBot
  ) VALUES (
    @id, @name, @email, @passwordHash, @location, @connectedAsset, @assetType, @assetCategory,
    @canExportToGrid, @requestedReduction, @responseStatus, @acceptedAt,
    @originalLoad, @currentLoad, @actualReduction, @exportPower,
    @energyShifted, @estimatedReward, @ramping, @isBot
  )
`);
const stmtUpdate = db.prepare(`
  UPDATE users SET
    name = @name,
    email = @email,
    passwordHash = @passwordHash,
    location = @location,
    connectedAsset = @connectedAsset,
    assetType = @assetType,
    assetCategory = @assetCategory,
    canExportToGrid = @canExportToGrid,
    requestedReduction = @requestedReduction,
    responseStatus = @responseStatus,
    acceptedAt = @acceptedAt,
    originalLoad = @originalLoad,
    currentLoad = @currentLoad,
    actualReduction = @actualReduction,
    exportPower = @exportPower,
    energyShifted = @energyShifted,
    estimatedReward = @estimatedReward,
    ramping = @ramping,
    isBot = @isBot,
    updatedAt = datetime('now')
  WHERE id = @id
`);
const stmtDelete = db.prepare('DELETE FROM users WHERE id = ?');
const stmtCount = db.prepare('SELECT COUNT(*) as count FROM users');
const stmtCountBots = db.prepare('SELECT COUNT(*) as count FROM users WHERE isBot = 1');
const stmtGetRealUsers = db.prepare('SELECT * FROM users WHERE isBot = 0 ORDER BY createdAt DESC');
const stmtGetBots = db.prepare('SELECT * FROM users WHERE isBot = 1 ORDER BY createdAt DESC');

function rowToUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    location: row.location,
    connectedAsset: row.connectedAsset,
    assetType: row.assetType,
    assetCategory: row.assetCategory,
    canExportToGrid: Boolean(row.canExportToGrid),
    requestedReduction: row.requestedReduction,
    responseStatus: row.responseStatus,
    acceptedAt: row.acceptedAt,
    originalLoad: row.originalLoad,
    currentLoad: row.currentLoad,
    actualReduction: row.actualReduction,
    exportPower: row.exportPower,
    energyShifted: row.energyShifted,
    estimatedReward: row.estimatedReward,
    ramping: Boolean(row.ramping),
    isBot: Boolean(row.isBot),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/** Get all persisted users */
function getAllUsers() {
  return stmtGetAll.all().map(rowToUser);
}

/** Get a single user by ID */
function getUserById(id) {
  return rowToUser(stmtGetById.get(id));
}

/** Get a single user by email */
function getUserByEmail(email) {
  return rowToUser(stmtGetByEmail.get(email));
}

/** Get a user by a browser session token */
function getUserBySessionToken(sessionToken) {
  return rowToUser(stmtGetBySessionToken.get(sessionToken));
}

/** Store or clear a browser session token */
function setSessionToken(userId, sessionToken) {
  stmtSetSessionToken.run(sessionToken, userId);
}

/** Get a password hash for authentication without exposing it in user state */
function getPasswordHashByEmail(email) {
  return stmtGetPasswordHashByEmail.get(email)?.passwordHash || null;
}

/** Add or replace a single user */
function addUser(user) {
  const existing = stmtGetById.get(user.id);
  // Convert booleans to integers for SQLite
  const params = {
    ...user,
    passwordHash: user.passwordHash ?? existing?.passwordHash ?? null,
    assetCategory: user.assetCategory || 'demand-response',
    canExportToGrid: user.canExportToGrid ? 1 : 0,
    ramping: user.ramping ? 1 : 0,
    isBot: user.isBot ? 1 : 0,
  };
  if (existing) {
    stmtUpdate.run(params);
  } else {
    stmtInsert.run(params);
  }
}

/** Update users in bulk (e.g. after per-tick simulation step) */
function updateUsers(userArray) {
  const transaction = db.transaction((users) => {
    for (const user of users) {
      const existing = stmtGetById.get(user.id);
      const params = {
        ...user,
        passwordHash: user.passwordHash ?? existing?.passwordHash ?? null,
        assetCategory: user.assetCategory || 'demand-response',
        canExportToGrid: user.canExportToGrid ? 1 : 0,
        ramping: user.ramping ? 1 : 0,
        isBot: user.isBot ? 1 : 0,
      };
      if (existing) {
        stmtUpdate.run(params);
      } else {
        stmtInsert.run(params);
      }
    }
  });
  transaction(userArray);
}

/** Get only real (non-bot) users */
function getRealUsers() {
  return stmtGetRealUsers.all().map(rowToUser);
}

/** Get only bot users */
function getBotUsers() {
  return stmtGetBots.all().map(rowToUser);
}

/** Get user count */
function getUserCount() {
  return stmtCount.get().count;
}

/** Get bot count */
function getBotCount() {
  return stmtCountBots.get().count;
}

/** Delete a user by ID */
function deleteUser(id) {
  stmtDelete.run(id);
}

/** Close database connection */
function close() {
  db.close();
}

module.exports = {
  getAllUsers,
  getUserById,
  getUserByEmail,
  getUserBySessionToken,
  setSessionToken,
  getPasswordHashByEmail,
  addUser,
  updateUsers,
  getRealUsers,
  getBotUsers,
  getUserCount,
  getBotCount,
  deleteUser,
  close,
};