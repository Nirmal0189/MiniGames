# Email Configuration Guide

## Setup Instructions

To enable email verification for password reset, you need to configure your email credentials.

### For Gmail Users:

1. **Enable 2-Step Verification** on your Google Account:
   - Go to https://myaccount.google.com/security
   - Enable 2-Step Verification

2. **Generate App Password**:
   - Go to https://myaccount.google.com/apppasswords
   - Select "Mail" and "Windows Computer"
   - Click "Generate"
   - Copy the 16-character password

3. **Update Configuration**:
   - Open `services/emailService.js`
   - Replace `your-email@gmail.com` with your Gmail address
   - Replace `your-app-password` with the generated app password

### For Other Email Providers:

#### Outlook/Hotmail:
```javascript
service: 'outlook',
auth: {
    user: 'your-email@outlook.com',
    pass: 'your-password'
}
```

#### Yahoo:
```javascript
service: 'yahoo',
auth: {
    user: 'your-email@yahoo.com',
    pass: 'your-app-password'
}
```

#### Custom SMTP:
```javascript
host: 'smtp.example.com',
port: 587,
secure: false,
auth: {
    user: 'your-email@example.com',
    pass: 'your-password'
}
```

## Security Notes:

⚠️ **IMPORTANT**: Never commit your email credentials to version control!

- Add `services/emailService.js` to `.gitignore`
- Use environment variables in production
- Keep your app password secure

## Testing:

After configuration, the system will:
1. Send a verification email when user requests password reset
2. Email contains a secure link valid for 1 hour
3. User clicks link to reset password
4. Token is verified before allowing password change
