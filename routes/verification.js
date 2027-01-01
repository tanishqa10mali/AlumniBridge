const express = require('express');
const bcrypt = require('bcrypt');
const { runVerificationAgent } = require('../agents/verificationAgent');
const { AlumniUser, PendingAlumniRequest, AiActivityLog } = require('../models');

module.exports = function (transporter) {
    const router = express.Router();

    // 1. AUTO-VERIFY ALUMNI
    router.post('/verify', async (req, res) => {
        try {
            const result = await runVerificationAgent(req.body);

            // Log activity just like your teammate's postAssistant does
            await AiActivityLog.create({
                agent_name: 'verification_agent',
                actor_id: String(req.body.prn || req.body.email || 'anonymous'),
                actor_role: 'Alumni',
                action: 'verify_registration',
                status: result.verified ? 'verified' : (result.type || 'failed'),
                meta: { prn: req.body.prn, email: req.body.email },
            }).catch(() => {});

            if (result.verified) return res.status(200).json(result);
            if (result.type === 'TYPO_DETECTED') return res.status(409).json(result);
            return res.status(400).json(result);
        } catch (error) {
            console.error('Verification Agent Error:', error);
            return res.status(500).json({ error: 'Internal server error during verification.' });
        }
    });

    // 2. COMPLETE REGISTRATION (After verified === true, user sets password)
    router.post('/complete-registration', async (req, res) => {
        const { fullName, email, batchYear, department, password } = req.body;
        try {
            if (!password || String(password).length < 6) {
                return res.status(400).json({ error: 'Password must be at least 6 characters.' });
            }

            const cleanEmail = String(email || '').trim().toLowerCase();
            const hashedPassword = await bcrypt.hash(password, 10);

            await AlumniUser.create({
                full_name: fullName,
                email: cleanEmail,
                batch_year: Number(batchYear),
                department,
                username: cleanEmail,
                password_hash: hashedPassword,
                is_first_login: false,
            });

            // Remove any old pending request if it existed
            await PendingAlumniRequest.findOneAndDelete({ email: cleanEmail });

            // Send welcome/security email
            if (transporter) {
                transporter.sendMail({
                    from: process.env.EMAIL_USER,
                    to: cleanEmail,
                    subject: 'Welcome to AlumniBridge - Account Verified',
                    text: `Hello ${fullName},\n\nYour AlumniBridge account has been automatically verified and activated!\n\nUsername: ${cleanEmail}\nYou can now log in with the password you just created.`,
                }).catch(err => console.error('Welcome email error:', err));
            }

            return res.status(201).json({
                message: 'Registration complete! You can now log in.',
                username: cleanEmail,
            });
        } catch (err) {
            if (err && (err.code === 11000 || err.code === 'ER_DUP_ENTRY')) {
                return res.status(400).json({ error: 'An alumni account with this email already exists.' });
            }
            console.error('Complete Registration Error:', err);
            return res.status(500).json({ error: 'Database error while completing registration.' });
        }
    });

    return router;
};