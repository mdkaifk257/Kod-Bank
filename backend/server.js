const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const db = require('./database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET_KEY = process.env.SECRET_KEY || 'kodbank_dev_secret_change_in_production';

// Middleware
app.use(cors({
    origin: function (origin, callback) {
        // Allow localhost (development) and any Vercel deployment (production)
        if (
            !origin ||
            /^http:\/\/localhost:\d+$/.test(origin) ||
            /\.vercel\.app$/.test(origin) ||
            origin === (process.env.FRONTEND_URL || '')
        ) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Health check endpoint (used by Railway)
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'KodBank API is running', timestamp: new Date().toISOString() });
});

// Registration Route
app.post('/api/register', async (req, res) => {
    const { username, password, email, mobile } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const stmt = db.prepare('INSERT INTO users (username, password, email, mobile) VALUES (?, ?, ?, ?)');
        const info = stmt.run(username, hashedPassword, email, mobile);
        res.status(201).json({ message: 'User registered successfully', userId: info.lastInsertRowid });
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            if (error.message.includes('users.username')) {
                return res.status(400).json({ error: 'Username already exists' });
            }
            if (error.message.includes('users.email')) {
                return res.status(400).json({ error: 'Email already exists' });
            }
        }
        res.status(500).json({ error: error.message });
    }
});

// Login Route
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
        const user = stmt.get(username);

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user.id, username: user.username }, SECRET_KEY, { expiresIn: '1h' });

        // Store token in database
        const insertToken = db.prepare('INSERT INTO tokens (user_id, token) VALUES (?, ?)');
        insertToken.run(user.id, token);

        // Send token as cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: false, // Set to true in production with HTTPS
            sameSite: 'lax'
        });

        res.json({ message: 'Login successful' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Middleware to verify token from database
const verifyToken = (req, res, next) => {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ error: 'No token provided' });

    try {
        const decoded = jwt.verify(token, SECRET_KEY);

        // Check if token exists in database
        const stmt = db.prepare('SELECT * FROM tokens WHERE token = ? AND user_id = ?');
        const storedToken = stmt.get(token, decoded.id);

        if (!storedToken) {
            return res.status(401).json({ error: 'Invalid or expired token' });
        }

        req.user = decoded;
        next();
    } catch (error) {
        res.status(401).json({ error: 'Invalid token' });
    }
};

// Check Balance Route
app.get('/api/balance', verifyToken, (req, res) => {
    try {
        const stmt = db.prepare('SELECT balance FROM users WHERE id = ?');
        const user = stmt.get(req.user.id);
        res.json({ balance: user.balance });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Transfer Money Route
app.post('/api/transfer', verifyToken, (req, res) => {
    const { recipientUsername, amount } = req.body;
    const transferAmount = parseInt(amount);

    if (!recipientUsername || !transferAmount || transferAmount <= 0) {
        return res.status(400).json({ error: 'Invalid recipient or amount' });
    }

    try {
        // Get sender
        const sender = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
        if (!sender) return res.status(404).json({ error: 'Sender not found' });

        // Prevent self-transfer
        if (sender.username === recipientUsername) {
            return res.status(400).json({ error: 'Cannot transfer to yourself' });
        }

        // Get recipient
        const recipient = db.prepare('SELECT * FROM users WHERE username = ?').get(recipientUsername);
        if (!recipient) return res.status(404).json({ error: 'Recipient not found' });

        // Check sufficient balance
        if (sender.balance < transferAmount) {
            return res.status(400).json({ error: 'Insufficient balance' });
        }

        // Atomic transaction
        const transfer = db.transaction(() => {
            db.prepare('UPDATE users SET balance = balance - ? WHERE id = ?').run(transferAmount, sender.id);
            db.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(transferAmount, recipient.id);

            // Log for sender
            db.prepare('INSERT INTO transactions (user_id, type, amount, recipient_username, description) VALUES (?, ?, ?, ?, ?)').run(
                sender.id, 'transfer_out', transferAmount, recipientUsername, `Sent ₹${transferAmount} to ${recipientUsername}`
            );
            // Log for recipient
            db.prepare('INSERT INTO transactions (user_id, type, amount, recipient_username, description) VALUES (?, ?, ?, ?, ?)').run(
                recipient.id, 'transfer_in', transferAmount, sender.username, `Received ₹${transferAmount} from ${sender.username}`
            );
        });

        transfer();

        const updatedSender = db.prepare('SELECT balance FROM users WHERE id = ?').get(sender.id);
        res.json({ message: `Successfully transferred ₹${transferAmount} to ${recipientUsername}`, balance: updatedSender.balance });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Deposit Money Route
app.post('/api/deposit', verifyToken, (req, res) => {
    const { amount } = req.body;
    const depositAmount = parseInt(amount);

    if (!depositAmount || depositAmount <= 0 || depositAmount > 100000) {
        return res.status(400).json({ error: 'Invalid amount. Must be between ₹1 and ₹1,00,000' });
    }

    try {
        db.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(depositAmount, req.user.id);
        db.prepare('INSERT INTO transactions (user_id, type, amount, description) VALUES (?, ?, ?, ?)').run(
            req.user.id, 'deposit', depositAmount, `Deposited ₹${depositAmount}`
        );

        const user = db.prepare('SELECT balance FROM users WHERE id = ?').get(req.user.id);
        res.json({ message: `Successfully deposited ₹${depositAmount}`, balance: user.balance });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Withdraw Money Route
app.post('/api/withdraw', verifyToken, (req, res) => {
    const { amount } = req.body;
    const withdrawAmount = parseInt(amount);

    if (!withdrawAmount || withdrawAmount <= 0) {
        return res.status(400).json({ error: 'Invalid amount' });
    }

    try {
        const user = db.prepare('SELECT balance FROM users WHERE id = ?').get(req.user.id);
        if (user.balance < withdrawAmount) {
            return res.status(400).json({ error: 'Insufficient balance' });
        }

        db.prepare('UPDATE users SET balance = balance - ? WHERE id = ?').run(withdrawAmount, req.user.id);
        db.prepare('INSERT INTO transactions (user_id, type, amount, description) VALUES (?, ?, ?, ?)').run(
            req.user.id, 'withdrawal', withdrawAmount, `Withdrew ₹${withdrawAmount}`
        );

        const updatedUser = db.prepare('SELECT balance FROM users WHERE id = ?').get(req.user.id);
        res.json({ message: `Successfully withdrew ₹${withdrawAmount}`, balance: updatedUser.balance });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Transaction History Route
app.get('/api/transactions', verifyToken, (req, res) => {
    const { type, minAmount, maxAmount } = req.query;
    try {
        let query = 'SELECT id, type, amount, recipient_username, description, created_at FROM transactions WHERE user_id = ?';
        const params = [req.user.id];

        if (type) {
            query += ' AND type = ?';
            params.push(type);
        }
        if (minAmount) {
            query += ' AND amount >= ?';
            params.push(parseInt(minAmount));
        }
        if (maxAmount) {
            query += ' AND amount <= ?';
            params.push(parseInt(maxAmount));
        }

        query += ' ORDER BY created_at DESC LIMIT 50';
        const transactions = db.prepare(query).all(...params);
        res.json({ transactions });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// User Profile Route
app.get('/api/profile', verifyToken, (req, res) => {
    try {
        const user = db.prepare('SELECT id, username, email, mobile, balance FROM users WHERE id = ?').get(req.user.id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update Profile Route
app.put('/api/profile', verifyToken, (req, res) => {
    const { email, mobile } = req.body;
    try {
        db.prepare('UPDATE users SET email = ?, mobile = ? WHERE id = ?').run(email, mobile, req.user.id);
        const user = db.prepare('SELECT id, username, email, mobile, balance FROM users WHERE id = ?').get(req.user.id);
        res.json({ message: 'Profile updated successfully', user });
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(400).json({ error: 'Email already exists' });
        }
        res.status(500).json({ error: error.message });
    }
});

// Change Password Route
app.post('/api/change-password', verifyToken, async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    try {
        const user = db.prepare('SELECT password FROM users WHERE id = ?').get(req.user.id);
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Incorrect current password' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashedPassword, req.user.id);
        res.json({ message: 'Password changed successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Logout Route
app.post('/api/logout', verifyToken, (req, res) => {
    try {
        db.prepare('DELETE FROM tokens WHERE user_id = ? AND token = ?').run(req.user.id, req.cookies.token);
        res.clearCookie('token');
        res.json({ message: 'Logged out successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
