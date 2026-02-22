const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'bank.db'));

// Create Users table
const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE,
        mobile TEXT,
        password TEXT NOT NULL,
        balance INTEGER DEFAULT 1000
    )
`;

// Migration to add columns if they don't exist (for existing databases)
try {
    const tableInfo = db.prepare('PRAGMA table_info(users)').all();
    const hasEmail = tableInfo.some(col => col.name === 'email');
    const hasMobile = tableInfo.some(col => col.name === 'mobile');

    if (!hasEmail) {
        db.exec('ALTER TABLE users ADD COLUMN email TEXT UNIQUE');
    }
    if (!hasMobile) {
        db.exec('ALTER TABLE users ADD COLUMN mobile TEXT');
    }
} catch (error) {
    console.error('Error migrating database:', error);
}

// Create Tokens table for JWT storage
const createTokensTable = `
    CREATE TABLE IF NOT EXISTS tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )
`;

// Create Transactions table for tracking all banking operations
const createTransactionsTable = `
    CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        type TEXT NOT NULL,
        amount INTEGER NOT NULL,
        recipient_username TEXT,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )
`;

db.exec(createUsersTable);
db.exec(createTokensTable);
db.exec(createTransactionsTable);

module.exports = db;
