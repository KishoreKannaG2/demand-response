const fs = require('fs');
const path = require('path');

// Persistence file – lives next to server.js (or overwrite via DB_PATH env var)
const dbPath = process.env.DB_PATH || path.resolve(__dirname, 'users.json');

// Ensure the directory for the DB file exists
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

/** Read the JSON file; return empty array if missing / empty */
function readUsers() {
  try {
    const data = fs.readFileSync(dbPath, 'utf8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

/** Write the user array to the JSON file */
function writeUsers(users) {
  fs.writeFileSync(dbPath, JSON.stringify(users, null, 2));
}

/** Initialise / reload users from persistence on server start */
let cachedUsers = readUsers();

/** Get all persisted users (calls read every time for freshness) */
function getAllUsers() {
  return cachedUsers;
}

/** Add or replace a single user in the persisted array + rewrite file */
function addUser(user) {
  // If a user with same id exists, replace; otherwise push
  const idx = cachedUsers.findIndex(u => u.id === user.id);
  if (idx >= 0) {
    cachedUsers[idx] = user;
  } else {
    cachedUsers.push(user);
  }
  writeUsers(cachedUsers);
}

/** Update users in bulk (e.g. after per‑tick simulation step) */
function updateUsers(userArray) {
  cachedUsers = userArray;
  writeUsers(userArray);
}

module.exports = {
  getAllUsers,
  addUser,
  updateUsers,
};
