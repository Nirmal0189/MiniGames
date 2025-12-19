const nodemailer = require('nodemailer');

// Email configuration
// IMPORTANT: Replace these with your actual email credentials
const EMAIL_CONFIG = {
    service: 'gmail', // or 'outlook', 'yahoo', etc.
    auth: {
        user: 'your-email@gmail.com', // Replace with your email
        pass: 'your-app-password'      // Replace with your app password
    }
};

// Create transporter
const transporter = nodemailer.createTransport(EMAIL_CONFIG);

// Send password reset email
async function sendPasswordResetEmail(to, resetToken, username) {
    const resetLink = `http://localhost:3000/reset-password.html?token=${resetToken}`;

    const mailOptions = {
        from: EMAIL_CONFIG.auth.user,
        to: to,
        subject: '🔐 Gaming Zone - Password Reset Request',
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        max-width: 600px;
                        margin: 0 auto;
                        padding: 20px;
                    }
                    .container {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        padding: 30px;
                        border-radius: 10px;
                        color: white;
                    }
                    .content {
                        background: white;
                        padding: 30px;
                        border-radius: 10px;
                        color: #333;
                        margin-top: 20px;
                    }
                    .button {
                        display: inline-block;
                        padding: 15px 30px;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        text-decoration: none;
                        border-radius: 5px;
                        font-weight: bold;
                        margin: 20px 0;
                    }
                    .footer {
                        margin-top: 20px;
                        font-size: 12px;
                        color: #999;
                        text-align: center;
                    }
                    .warning {
                        background: #fff3cd;
                        border-left: 4px solid #ffc107;
                        padding: 10px;
                        margin: 15px 0;
                        color: #856404;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <h1>🎮 Gaming Zone</h1>
                    <div class="content">
                        <h2>Password Reset Request</h2>
                        <p>Hello <strong>${username}</strong>,</p>
                        <p>We received a request to reset your password. Click the button below to create a new password:</p>
                        
                        <a href="${resetLink}" class="button">Reset Password</a>
                        
                        <p>Or copy and paste this link into your browser:</p>
                        <p style="background: #f5f5f5; padding: 10px; border-radius: 5px; word-break: break-all;">
                            ${resetLink}
                        </p>
                        
                        <div class="warning">
                            <strong>⚠️ Security Notice:</strong>
                            <ul>
                                <li>This link will expire in <strong>1 hour</strong></li>
                                <li>If you didn't request this, please ignore this email</li>
                                <li>Never share this link with anyone</li>
                            </ul>
                        </div>
                        
                        <p>If you have any questions, please contact our support team.</p>
                        
                        <p>Best regards,<br>
                        <strong>Gaming Zone Team</strong></p>
                    </div>
                </div>
                <div class="footer">
                    <p>This is an automated email. Please do not reply to this message.</p>
                    <p>&copy; 2025 Gaming Zone. All rights reserved.</p>
                </div>
            </body>
            </html>
        `
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('Password reset email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error sending email:', error);
        return { success: false, error: error.message };
    }
}

// Verify email configuration
async function verifyEmailConfig() {
    try {
        await transporter.verify();
        console.log('Email server is ready to send emails');
        return true;
    } catch (error) {
        console.error('Email configuration error:', error);
        return false;
    }
}

module.exports = {
    sendPasswordResetEmail,
    verifyEmailConfig
};
