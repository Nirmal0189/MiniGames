const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const { authenticateToken, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();
const USERS_FILE = path.join(__dirname, '..', 'users.json');

// Helper functions
function readUsers() {
    try {
        const data = fs.readFileSync(USERS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading users:', error);
        return [];
    }
}

function writeUsers(users) {
    try {
        fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 4));
        return true;
    } catch (error) {
        console.error('Error writing users:', error);
        return false;
    }
}

// Register endpoint
router.post('/register', async (req, res) => {
    try {
        const { username, email, password, fullName } = req.body;

        // Validation
        if (!username || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Username, email, and password are required'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters long'
            });
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid email format'
            });
        }

        const users = readUsers();

        // Check if user already exists
        if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
            return res.status(400).json({
                success: false,
                message: 'Username already exists'
            });
        }

        if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
            return res.status(400).json({
                success: false,
                message: 'Email already registered'
            });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create new user
        const newUser = {
            id: Date.now().toString(),
            username,
            email,
            fullName: fullName || username,
            password: hashedPassword,
            createdAt: new Date().toISOString(),
            gamesPlayed: 0,
            favoriteGames: [],
            achievements: [],
            stats: {
                totalPlayTime: 0,
                gamesCompleted: 0,
                highScores: {}
            }
        };

        users.push(newUser);

        if (writeUsers(users)) {
            // Create token
            const token = jwt.sign(
                { id: newUser.id, username: newUser.username, email: newUser.email },
                JWT_SECRET,
                { expiresIn: '7d' }
            );

            // Set cookie
            res.cookie('token', token, {
                httpOnly: true,
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
                sameSite: 'strict'
            });

            // Return user data (without password)
            const { password: _, ...userWithoutPassword } = newUser;

            res.json({
                success: true,
                message: 'Registration successful',
                user: userWithoutPassword,
                token
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'Failed to save user data'
            });
        }
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during registration'
        });
    }
});

// Login endpoint
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Validation
        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: 'Username and password are required'
            });
        }

        const users = readUsers();

        // Find user (allow login with username or email)
        const user = users.find(u =>
            u.username.toLowerCase() === username.toLowerCase() ||
            u.email.toLowerCase() === username.toLowerCase()
        );

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid username or password'
            });
        }

        // Verify password
        const validPassword = await bcrypt.compare(password, user.password);

        if (!validPassword) {
            return res.status(401).json({
                success: false,
                message: 'Invalid username or password'
            });
        }

        // Update last login
        user.lastLogin = new Date().toISOString();
        writeUsers(users);

        // Create token
        const token = jwt.sign(
            { id: user.id, username: user.username, email: user.email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Set cookie
        res.cookie('token', token, {
            httpOnly: true,
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
            sameSite: 'strict'
        });

        // Return user data (without password)
        const { password: _, ...userWithoutPassword } = user;

        res.json({
            success: true,
            message: 'Login successful',
            user: userWithoutPassword,
            token
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during login'
        });
    }
});

// Logout endpoint
router.post('/logout', (req, res) => {
    res.clearCookie('token');
    res.json({
        success: true,
        message: 'Logged out successfully'
    });
});

// Get current user profile
router.get('/profile', authenticateToken, (req, res) => {
    try {
        const users = readUsers();
        const user = users.find(u => u.id === req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Return user data (without password)
        const { password: _, ...userWithoutPassword } = user;

        res.json({
            success: true,
            user: userWithoutPassword
        });
    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// Update user profile
router.put('/profile', authenticateToken, async (req, res) => {
    try {
        const { fullName, email, currentPassword, newPassword } = req.body;
        const users = readUsers();
        const userIndex = users.findIndex(u => u.id === req.user.id);

        if (userIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = users[userIndex];

        // Update basic info
        if (fullName) user.fullName = fullName;

        // Update email if changed
        if (email && email !== user.email) {
            // Check if email already exists
            if (users.some((u, i) => i !== userIndex && u.email.toLowerCase() === email.toLowerCase())) {
                return res.status(400).json({
                    success: false,
                    message: 'Email already in use'
                });
            }
            user.email = email;
        }

        // Update password if provided
        if (currentPassword && newPassword) {
            const validPassword = await bcrypt.compare(currentPassword, user.password);
            if (!validPassword) {
                return res.status(401).json({
                    success: false,
                    message: 'Current password is incorrect'
                });
            }

            if (newPassword.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: 'New password must be at least 6 characters long'
                });
            }

            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(newPassword, salt);
        }

        user.updatedAt = new Date().toISOString();
        users[userIndex] = user;

        if (writeUsers(users)) {
            const { password: _, ...userWithoutPassword } = user;
            res.json({
                success: true,
                message: 'Profile updated successfully',
                user: userWithoutPassword
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'Failed to update profile'
            });
        }
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// Add game to favorites
router.post('/favorites/:gameTitle', authenticateToken, (req, res) => {
    try {
        const { gameTitle } = req.params;
        const users = readUsers();
        const userIndex = users.findIndex(u => u.id === req.user.id);

        if (userIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = users[userIndex];

        if (!user.favoriteGames.includes(gameTitle)) {
            user.favoriteGames.push(gameTitle);
            users[userIndex] = user;

            if (writeUsers(users)) {
                res.json({
                    success: true,
                    message: 'Game added to favorites',
                    favoriteGames: user.favoriteGames
                });
            } else {
                res.status(500).json({
                    success: false,
                    message: 'Failed to update favorites'
                });
            }
        } else {
            res.json({
                success: true,
                message: 'Game already in favorites',
                favoriteGames: user.favoriteGames
            });
        }
    } catch (error) {
        console.error('Add favorite error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// Remove game from favorites
router.delete('/favorites/:gameTitle', authenticateToken, (req, res) => {
    try {
        const { gameTitle } = req.params;
        const users = readUsers();
        const userIndex = users.findIndex(u => u.id === req.user.id);

        if (userIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = users[userIndex];
        user.favoriteGames = user.favoriteGames.filter(g => g !== gameTitle);
        users[userIndex] = user;

        if (writeUsers(users)) {
            res.json({
                success: true,
                message: 'Game removed from favorites',
                favoriteGames: user.favoriteGames
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'Failed to update favorites'
            });
        }
    } catch (error) {
        console.error('Remove favorite error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// Update game stats
router.post('/stats/game-played', authenticateToken, (req, res) => {
    try {
        const { gameTitle, playTime, score } = req.body;
        const users = readUsers();
        const userIndex = users.findIndex(u => u.id === req.user.id);

        if (userIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = users[userIndex];
        user.gamesPlayed += 1;
        user.stats.totalPlayTime += playTime || 0;

        // Update high score if provided
        if (score !== undefined) {
            if (!user.stats.highScores[gameTitle] || score > user.stats.highScores[gameTitle]) {
                user.stats.highScores[gameTitle] = score;
            }
        }

        users[userIndex] = user;

        if (writeUsers(users)) {
            res.json({
                success: true,
                message: 'Stats updated',
                stats: user.stats
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'Failed to update stats'
            });
        }
    } catch (error) {
        console.error('Update stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// Verify token endpoint
router.get('/verify', authenticateToken, (req, res) => {
    res.json({
        success: true,
        user: req.user
    });
});

// Forgot Password - Step 1: Send verification email
router.post('/forgot-password/send-email', async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email is required'
            });
        }

        const users = readUsers();
        const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

        if (!user) {
            // Don't reveal if email exists or not for security
            return res.json({
                success: true,
                message: 'If an account exists with this email, you will receive a password reset link shortly.'
            });
        }

        // Generate reset token
        const crypto = require('crypto');
        const resetToken = crypto.randomBytes(32).toString('hex');
        const tokenExpiry = Date.now() + 3600000; // 1 hour from now

        // Store reset token
        const TOKENS_FILE = path.join(__dirname, '..', 'resetTokens.json');
        let tokens = [];
        try {
            const data = fs.readFileSync(TOKENS_FILE, 'utf8');
            tokens = JSON.parse(data);
        } catch (error) {
            tokens = [];
        }

        // Remove old tokens for this user
        tokens = tokens.filter(t => t.email !== email);

        // Add new token
        tokens.push({
            email: email,
            token: resetToken,
            expiry: tokenExpiry,
            createdAt: new Date().toISOString()
        });

        fs.writeFileSync(TOKENS_FILE, JSON.stringify(tokens, null, 4));

        // Send email
        const { sendPasswordResetEmail } = require('../services/emailService');
        const emailResult = await sendPasswordResetEmail(email, resetToken, user.username);

        if (emailResult.success) {
            res.json({
                success: true,
                message: 'Password reset link has been sent to your email address.'
            });
        } else {
            // Fallback: Return link directly if email fails (for testing)
            const resetLink = `http://localhost:3000/reset-password.html?token=${resetToken}`;
            res.json({
                success: true,
                message: 'Email service not configured. Use this link to reset your password:',
                resetLink: resetLink,
                testMode: true
            });
        }
    } catch (error) {
        console.error('Send reset email error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
});

// Forgot Password - Step 2: Verify reset token
router.get('/forgot-password/verify-token/:token', (req, res) => {
    try {
        const { token } = req.params;

        const TOKENS_FILE = path.join(__dirname, '..', 'resetTokens.json');
        let tokens = [];
        try {
            const data = fs.readFileSync(TOKENS_FILE, 'utf8');
            tokens = JSON.parse(data);
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset link'
            });
        }

        const resetToken = tokens.find(t => t.token === token);

        if (!resetToken) {
            return res.status(400).json({
                success: false,
                message: 'Invalid reset link'
            });
        }

        if (Date.now() > resetToken.expiry) {
            return res.status(400).json({
                success: false,
                message: 'Reset link has expired. Please request a new one.'
            });
        }

        res.json({
            success: true,
            message: 'Token is valid',
            email: resetToken.email
        });
    } catch (error) {
        console.error('Verify token error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// Forgot Password - Step 3: Reset password with token
router.post('/forgot-password/reset-with-token', async (req, res) => {
    try {
        const { token, newPassword } = req.body;

        if (!token || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Token and new password are required'
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters long'
            });
        }

        const TOKENS_FILE = path.join(__dirname, '..', 'resetTokens.json');
        let tokens = [];
        try {
            const data = fs.readFileSync(TOKENS_FILE, 'utf8');
            tokens = JSON.parse(data);
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset link'
            });
        }

        const resetToken = tokens.find(t => t.token === token);

        if (!resetToken) {
            return res.status(400).json({
                success: false,
                message: 'Invalid reset link'
            });
        }

        if (Date.now() > resetToken.expiry) {
            return res.status(400).json({
                success: false,
                message: 'Reset link has expired. Please request a new one.'
            });
        }

        // Update password
        const users = readUsers();
        const userIndex = users.findIndex(u => u.email.toLowerCase() === resetToken.email.toLowerCase());

        if (userIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Hash new password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        users[userIndex].password = hashedPassword;
        users[userIndex].passwordResetAt = new Date().toISOString();

        if (writeUsers(users)) {
            // Remove used token
            tokens = tokens.filter(t => t.token !== token);
            fs.writeFileSync(TOKENS_FILE, JSON.stringify(tokens, null, 4));

            res.json({
                success: true,
                message: 'Password reset successfully'
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'Failed to update password'
            });
        }
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

module.exports = router;
