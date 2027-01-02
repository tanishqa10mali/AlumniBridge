const searchAgentRoutes = require('./agents/searchAgent/routes');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const multer = require('multer');
const xlsx = require('xlsx');
const fs = require('fs');
const { AiActivityLog } = require('./models');
const { runPostAssistant } = require('./agents/postAssistant');
require('dotenv').config();

const connectDB = require('./db');
const {
    PendingAlumniRequest,
    AlumniUser,
    StudentUser,
    FacultyUser,
    AdminUser,
    DeptAdminHistory,
    Message,
    Event,
    DismissedEventAlert,
} = require('./models');

function getCell(row, candidates) {
    const keys = Object.keys(row);
    for (const key of keys) {
        const normalizedKey = key.trim().toLowerCase();
        if (candidates.includes(normalizedKey)) return row[key];
    }
    return undefined;
}

const DEPARTMENT_NAME_TO_CODE = {
    'cse': 'CSE', 'computer science and engineering': 'CSE',
    'csit': 'CSIT', 'computer science and information technology': 'CSIT',
    'cse (ai and ml)': 'CSE (AI & ML)', 'computer science and engineering (artificial intelligence and machine learning)': 'CSE (AI & ML)',
    'e and tc': 'E&TC', 'electronics and telecommunication engineering': 'E&TC',
    'mechanical': 'Mechanical', 'mechanical engineering': 'Mechanical',
    'mechatronics': 'Mechatronics', 'mechatronics engineering': 'Mechatronics',
    'electrical': 'Electrical', 'electrical engineering': 'Electrical',
    'robotics': 'Robotics', 'robotics and automation engineering': 'Robotics',
    'civil': 'Civil', 'civil engineering': 'Civil',
};

function normalizeDepartment(raw) {
    if (!raw) return raw;
    const key = String(raw).trim().toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ');
    return DEPARTMENT_NAME_TO_CODE[key] || raw;
}

function isDuplicateError(err) {
    return err && (err.code === 11000 || err.code === 'ER_DUP_ENTRY');
}

function isValidObjectId(id) {
    return mongoose.Types.ObjectId.isValid(id);
}

const app = express();
const upload = multer({ dest: 'uploads/' });

app.use(cors());
app.use(express.json({ limit: '6mb' }));
app.use(express.urlencoded({ extended: true, limit: '6mb' }));
app.use(express.static('public'));
app.use('/api/search', searchAgentRoutes);

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Access Denied: No token provided.' });

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
        req.user = user;
        next();
    });
};

require('./messageRoute')(app, authenticateToken);
require('./resumeRoute')(app, authenticateToken);

app.use('/api/birthday', require('./routes/birthday').router(authenticateToken));
app.use('/api/notifications', require('./routes/notifications')(authenticateToken));
app.use('/api/posts', require('./routes/posts')(authenticateToken));;


app.post('/api/ai/post-assistant/draft', authenticateToken, async (req, res) => {
    try {
        const result = await runPostAssistant({
            actor: req.user,
            input: req.body,
        });

        await AiActivityLog.create({
            agent_name: 'post_assistant',
            actor_id: String(req.user.id),
            actor_role: req.user.role,
            action: 'draft_post',
            status: result.status,
            meta: result.auditMeta,
        });

        if (result.status === 'blocked') {
            return res.status(400).json(result);
        }
        return res.status(200).json(result);
    } catch (error) {
        console.error('Post Assistant Error:', error);
        return res.status(500).json({ error: 'Failed to generate post draft.' });
    }
});

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

app.use('/api/verification', require('./routes/verification')(transporter));

app.get('/', (req, res) => {
    res.send('Alumni Platform API is running');
});

app.get('/', (req, res) => {
    res.send('Alumni Platform API is running');
});

// ==========================================
//        ALUMNI AUTHENTICATION ROUTES
// ==========================================
app.post('/api/auth/alumni-request', async (req, res) => {
    const { fullName, email, batchYear, department } = req.body;
    try {
        await PendingAlumniRequest.create({
            full_name: fullName,
            email: String(email || '').trim().toLowerCase(),
            batch_year: Number(batchYear),
            department,
        });
        res.status(201).json({ message: 'Registration request sent to Admin for approval!' });
    } catch (err) {
        if (isDuplicateError(err)) {
            return res.status(400).json({ error: 'A request with this email already exists.' });
        }
        console.error('Error saving request:', err);
        res.status(500).json({ error: 'Database error while submitting request.' });
    }
});

// ==========================================
//        ADMIN ROUTES
// ==========================================
app.get('/api/admin/pending-alumni', authenticateToken, async (req, res) => {
    try {
        const filter = req.user.role === 'Main Admin' ? {} : { department: req.user.department };
        const rows = await PendingAlumniRequest.find(filter).sort({ created_at: -1 }).lean();
        res.status(200).json(rows.map(r => ({ ...r, request_id: String(r._id) })));
    } catch (error) {
        console.error('Fetch Pending Alumni Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching requests.' });
    }
});

app.post('/api/admin/reject-alumni/:request_id', authenticateToken, async (req, res) => {
    const { request_id } = req.params;
    if (!isValidObjectId(request_id)) return res.status(404).json({ error: 'Pending request not found.' });
    try {
        const deleted = await PendingAlumniRequest.findByIdAndDelete(request_id);
        if (!deleted) return res.status(404).json({ error: 'Pending request not found.' });
        res.status(200).json({ message: 'Alumni request rejected and removed.' });
    } catch (error) {
        console.error('Reject Alumni Error:', error);
        res.status(500).json({ error: 'Internal server error during rejection.' });
    }
});

app.post('/api/admin/approve-alumni/:request_id', authenticateToken, async (req, res) => {
    const { request_id } = req.params;
    if (!isValidObjectId(request_id)) return res.status(404).json({ error: 'Pending request not found.' });

    try {
        const requestData = await PendingAlumniRequest.findById(request_id).lean();
        if (!requestData) return res.status(404).json({ error: 'Pending request not found.' });

        const generatedUsername = requestData.email.trim().toLowerCase();
        const hashedPassword = await bcrypt.hash(generatedUsername, 10);

        await AlumniUser.create({
            full_name: requestData.full_name,
            email: requestData.email,
            batch_year: requestData.batch_year,
            department: requestData.department,
            username: generatedUsername,
            password_hash: hashedPassword,
            is_first_login: false,
        });

        await PendingAlumniRequest.findByIdAndDelete(request_id);

        transporter.sendMail(
            {
                from: process.env.EMAIL_USER,
                to: requestData.email,
                subject: 'Welcome to AlumniBridge - Your Login Credentials',
                text: `Hello ${requestData.full_name},\n\nYour alumni registration has been approved by the Admin!\n\nUsername: ${generatedUsername}\nPassword: ${generatedUsername}\n\nType both in lowercase. Please log in and update your profile. You can change your password on the Profile page.`,
            },
            (error) => {
                if (error) {
                    console.error('Email error:', error);
                    return res.status(500).json({ error: 'User approved, but failed to send email.' });
                }
                res.status(200).json({ message: 'Alumni approved, moved to database, and email sent successfully!' });
            }
        );
    } catch (error) {
        if (isDuplicateError(error)) {
            return res.status(400).json({ error: 'An official alumni account with this email or username already exists.' });
        }
        console.error('Admin Approval Error:', error);
        res.status(500).json({ error: 'Internal server error during approval.' });
    }
});

// ==========================================
//        ADMIN USER MANAGEMENT ROUTES
// ==========================================
app.post('/api/admin/add-student', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const { prn, full_name, phone_number, department, email, graduation_year } = req.body;
    try {
        const defaultPassword = String(prn);
        const hashedPassword = await bcrypt.hash(defaultPassword, 10);
        await StudentUser.create({
            prn: String(prn).trim(),
            full_name,
            phone_number,
            department,
            email: String(email || '').trim().toLowerCase(),
            graduation_year: graduation_year ? Number(graduation_year) : null,
            password_hash: hashedPassword,
        });
        res.status(201).json({
            message: 'Student added successfully!',
            default_credentials: { email, password: defaultPassword },
        });
    } catch (error) {
        if (isDuplicateError(error)) {
            return res.status(400).json({ error: 'A student with this PRN or Email already exists.' });
        }
        console.error('Error adding student:', error);
        res.status(500).json({ error: 'Internal server error while adding student.' });
    }
});

app.post('/api/admin/add-faculty', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const { prn, full_name, phone_number, department, email, qualifications } = req.body;
    try {
        const defaultPassword = String(prn);
        const hashedPassword = await bcrypt.hash(defaultPassword, 10);
        await FacultyUser.create({
            prn: String(prn).trim(),
            full_name,
            phone_number,
            department,
            email: String(email || '').trim().toLowerCase(),
            qualifications,
            password_hash: hashedPassword,
        });
        res.status(201).json({
            message: 'Faculty added successfully!',
            default_credentials: { email, password: defaultPassword },
        });
    } catch (error) {
        if (isDuplicateError(error)) {
            return res.status(400).json({ error: 'A faculty member with this PRN or Email already exists.' });
        }
        console.error('Error adding faculty:', error);
        res.status(500).json({ error: 'Internal server error while adding faculty.' });
    }
});

app.post('/api/admin/bulk-upload-students', authenticateToken, upload.single('file'), async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

    try {
        const workbook = xlsx.readFile(req.file.path);
        const rows = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: '' });
        const docs = [];

        for (const row of rows) {
            const fullName = String(getCell(row, ['full name']) || '').trim();
            const email = String(getCell(row, ['college email', 'email']) || '').trim().toLowerCase();
            const prnRaw = getCell(row, ['prn']);
            if (!fullName || !email || prnRaw === undefined || prnRaw === '') continue;

            const prn = String(prnRaw).trim();
            const hashedPassword = await bcrypt.hash(prn, 10);
            docs.push({
                prn,
                full_name: fullName,
                phone_number: String(getCell(row, ['phone no.', 'phone no', 'phone number']) || '').trim(),
                department: String(getCell(row, ['department']) || '').trim(),
                email,
                graduation_year: Number(getCell(row, ['graduation year', 'gradution year'])) || null,
                password_hash: hashedPassword,
            });
        }

        fs.unlinkSync(req.file.path);
        if (docs.length === 0) {
            return res.status(400).json({ error: 'No valid rows found in the file.' });
        }

        await StudentUser.insertMany(docs, { ordered: true });
        res.status(201).json({ message: `Bulk upload successful! ${docs.length} students added to the database.` });
    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        if (isDuplicateError(error)) {
            return res.status(400).json({ error: 'Upload failed: A PRN or Email in the file already exists.' });
        }
        console.error('Bulk Upload Error:', error);
        res.status(500).json({ error: 'Internal server error during bulk upload.' });
    }
});

app.post('/api/admin/bulk-upload-faculty', authenticateToken, upload.single('file'), async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

    try {
        const workbook = xlsx.readFile(req.file.path);
        const rows = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: '' });
        const docs = [];

        for (const row of rows) {
            const fullName = String(getCell(row, ['full name']) || '').trim();
            const email = String(getCell(row, ['email id', 'email']) || '').trim().toLowerCase();
            const prnRaw = getCell(row, ['prn']);
            if (!fullName || !email || prnRaw === undefined || prnRaw === '') continue;

            const prn = String(prnRaw).trim();
            const hashedPassword = await bcrypt.hash(prn, 10);
            docs.push({
                prn,
                full_name: fullName,
                phone_number: String(getCell(row, ['phone no.', 'phone no', 'phone number']) || '').trim(),
                department: normalizeDepartment(getCell(row, ['department'])),
                email,
                qualifications: String(getCell(row, ['qualifications']) || '').trim(),
                password_hash: hashedPassword,
            });
        }

        fs.unlinkSync(req.file.path);
        if (docs.length === 0) {
            return res.status(400).json({ error: 'No valid rows found in the file.' });
        }

        await FacultyUser.insertMany(docs, { ordered: true });
        res.status(201).json({ message: `Bulk upload successful! ${docs.length} faculty members added to the database.` });
    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        if (isDuplicateError(error)) {
            return res.status(400).json({ error: 'Upload failed: A PRN or Email in the file already exists.' });
        }
        console.error('Bulk Upload Error:', error);
        res.status(500).json({ error: 'Internal server error during bulk upload.' });
    }
});

app.delete('/api/admin/remove-student/:email', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    try {
        const deleted = await StudentUser.findOneAndDelete({ email: req.params.email.toLowerCase() });
        if (!deleted) return res.status(404).json({ error: 'Student not found with that email.' });
        res.status(200).json({ message: 'Student removed successfully.' });
    } catch (error) {
        console.error('Error removing student:', error);
        res.status(500).json({ error: 'Internal server error while removing student.' });
    }
});

app.delete('/api/admin/remove-faculty/:email', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    try {
        const deleted = await FacultyUser.findOneAndDelete({ email: req.params.email.toLowerCase() });
        if (!deleted) return res.status(404).json({ error: 'Faculty member not found with that email.' });
        res.status(200).json({ message: 'Faculty member removed successfully.' });
    } catch (error) {
        console.error('Error removing faculty:', error);
        res.status(500).json({ error: 'Internal server error while removing faculty.' });
    }
});

// ==========================================
//    MAIN ADMIN: DEPARTMENT ADMIN ROUTES
// ==========================================
app.post('/api/admins/create-dept-admin', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin') {
        return res.status(403).json({ error: 'Access Denied: Only the Main Admin can create new Department Admins.' });
    }
    const { new_password, target_department, full_name, email } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(new_password, 10);
        const cleanEmail = String(email || '').trim().toLowerCase();

        await AdminUser.create({
            admin_username: cleanEmail,
            full_name,
            email: cleanEmail,
            password_hash: hashedPassword,
            role: 'Department Admin',
            department: target_department,
        });

        transporter.sendMail(
            {
                from: process.env.EMAIL_USER,
                to: cleanEmail,
                subject: 'You have been registered as a Department Admin - AlumniBridge',
                text: `Hello ${full_name},\n\nYou have been registered as the Department Admin for ${target_department} on AlumniBridge.\nUsername: ${cleanEmail}\nTemporary Password: ${new_password}`,
            },
            (mailErr) => {
                if (mailErr) console.error('Dept Admin welcome email failed:', mailErr);
            }
        );

        res.status(201).json({
            message: `Successfully created Department Admin for ${target_department}! A welcome email has been sent to ${cleanEmail}.`,
        });
    } catch (error) {
        if (isDuplicateError(error)) {
            return res.status(400).json({ error: 'An admin with this email already exists.' });
        }
        console.error('Error creating Dept Admin:', error);
        res.status(500).json({ error: 'Failed to create Department Admin in the database.' });
    }
});

app.get('/api/admins/check-email/:email', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin') return res.status(403).json({ error: 'Access Denied.' });
    try {
        const admin = await AdminUser.findOne({ email: req.params.email.toLowerCase() })
            .select('full_name email department role')
            .lean();
        if (!admin) return res.status(200).json({ exists: false });
        res.status(200).json({ exists: true, admin: { ...admin, admin_id: String(admin._id) } });
    } catch (error) {
        console.error('Error checking email:', error);
        res.status(500).json({ error: 'Failed to check email.' });
    }
});

app.get('/api/admins/dept-admins', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin') return res.status(403).json({ error: 'Access Denied.' });
    try {
        const rows = await AdminUser.find({ role: 'Department Admin' })
            .select('full_name email admin_username department')
            .sort({ department: 1, admin_username: 1 })
            .lean();
        res.status(200).json(rows.map(r => ({ ...r, admin_id: String(r._id) })));
    } catch (error) {
        console.error('Error fetching Dept Admins:', error);
        res.status(500).json({ error: 'Failed to fetch Department Admins.' });
    }
});

app.delete('/api/admins/dept-admin/:admin_id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin') return res.status(403).json({ error: 'Access Denied.' });
    const { admin_id } = req.params;
    if (!isValidObjectId(admin_id)) return res.status(404).json({ error: 'Department Admin not found.' });

    try {
        const admin = await AdminUser.findOne({ _id: admin_id, role: 'Department Admin' }).lean();
        if (!admin) return res.status(404).json({ error: 'Department Admin not found.' });

        await DeptAdminHistory.create({
            original_admin_id: String(admin._id),
            full_name: admin.full_name,
            email: admin.email,
            department: admin.department,
            removed_by_admin_id: String(req.user.id),
        });

        await AdminUser.deleteOne({ _id: admin_id, role: 'Department Admin' });
        res.status(200).json({ message: 'Department Admin removed and archived to history.' });
    } catch (error) {
        console.error('Error removing Dept Admin:', error);
        res.status(500).json({ error: 'Failed to remove Department Admin.' });
    }
});

app.get('/api/admins/dept-admin-history', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin') return res.status(403).json({ error: 'Access Denied.' });
    try {
        const rows = await DeptAdminHistory.find().sort({ department: 1, removed_at: -1 }).lean();
        res.status(200).json(rows.map(r => ({ ...r, history_id: String(r._id) })));
    } catch (error) {
        console.error('Error fetching admin history:', error);
        res.status(500).json({ error: 'Failed to fetch admin history.' });
    }
});

app.get('/api/admin/profile', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    try {
        const admin = await AdminUser.findById(req.user.id).select('-password_hash').lean();
        if (!admin) return res.status(404).json({ error: 'Admin not found.' });
        res.status(200).json({ data: { ...admin, admin_id: String(admin._id) } });
    } catch (error) {
        console.error('Error fetching admin profile:', error);
        res.status(500).json({ error: 'Failed to fetch admin profile.' });
    }
});

app.put('/api/admin/update-profile', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const { full_name, email, contact_number } = req.body;
    try {
        await AdminUser.findByIdAndUpdate(req.user.id, {
            full_name,
            email: String(email || '').trim().toLowerCase(),
            contact_number,
        });
        res.status(200).json({ message: 'Profile updated successfully.' });
    } catch (error) {
        console.error('Error updating admin profile:', error);
        res.status(500).json({ error: 'Failed to update admin profile.' });
    }
});

// ==========================================
//        LOGIN & FIRST-TIME LOGIN ROUTES
// ==========================================
app.post('/api/auth/login', async (req, res) => {
    const { username, password, role } = req.body;
    try {
if (role === 'Alumni') {
            const user = await AlumniUser.findOne({ username: String(username).includes('@') ? String(username).trim().toLowerCase() : String(username) }).lean();
            if (!user || !(await bcrypt.compare(password, user.password_hash))) {
                return res.status(401).json({ error: 'Invalid username or password.' });
            }
            const id = String(user._id);
            const token = jwt.sign({ id, role: 'Alumni', email: user.email }, process.env.JWT_SECRET, { expiresIn: '24h' });

            transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: user.email,
                subject: 'Security Alert: New Login to AlumniBridge',
                text: `Hello ${user.full_name},\n\nYou just logged in to the AlumniBridge portal on ${new Date().toLocaleString()}.\n\nIf this wasn't you, please change your password immediately.`,
            }).catch(err => console.error('Login alert email error:', err));

            return res.status(200).json({
                message: 'Login successful!',
                token,
                isFirstLogin: false,
                user: { id, username: user.username, name: user.full_name, email: user.email, role: 'Alumni' },
            });
        }

        if (role === 'Student') {
            const user = await StudentUser.findOne({ prn: String(username) }).lean();
            if (!user || !(await bcrypt.compare(password, user.password_hash))) {
                return res.status(401).json({ error: 'Invalid PRN or password.' });
            }
            const id = String(user._id);
            const token = jwt.sign({ id, role: 'Student', email: user.email }, process.env.JWT_SECRET, { expiresIn: '24h' });
            return res.status(200).json({
                message: 'Login successful!',
                token,
                user: { id, prn: user.prn, name: user.full_name, email: user.email, department: user.department, role: 'Student' },
            });
        }

        if (role === 'Faculty') {
            const user = await FacultyUser.findOne({ prn: String(username) }).lean();
            if (!user || !(await bcrypt.compare(password, user.password_hash))) {
                return res.status(401).json({ error: 'Invalid PRN or password.' });
            }
            const id = String(user._id);
            const token = jwt.sign({ id, role: 'Faculty', email: user.email }, process.env.JWT_SECRET, { expiresIn: '24h' });
            return res.status(200).json({
                message: 'Login successful!',
                token,
                user: { id, prn: user.prn, name: user.full_name, email: user.email, department: user.department, role: 'Faculty' },
            });
        }

        if (role === 'Admin') {
            const adminUser = await AdminUser.findOne({ admin_username: username }).lean();
            if (!adminUser) return res.status(401).json({ error: 'Admin account not found.' });
            if (!(await bcrypt.compare(password, adminUser.password_hash))) {
                return res.status(401).json({ error: 'Invalid Admin credentials.' });
            }
            const id = String(adminUser._id);
            const token = jwt.sign(
                { id, role: adminUser.role, department: adminUser.department, email: adminUser.email },
                process.env.JWT_SECRET,
                { expiresIn: '24h' }
            );
            return res.status(200).json({
                message: `${adminUser.role} Login successful!`,
                token,
                user: {
                    username: adminUser.admin_username,
                    role: adminUser.role,
                    department: adminUser.department,
                    email: adminUser.email,
                },
            });
        }

        return res.status(400).json({ error: 'Invalid role provided.' });
    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ error: 'Internal server error during login.' });
    }
});


app.put('/api/alumni/update-profile', async (req, res) => {
    const {
        username, native_place, current_company, past_company,
        job_title, job_field, experience_years, expertise,
        location, linkedin_url, phone_number, profile_picture_url,
    } = req.body;

    try {
        const updated = await AlumniUser.findOneAndUpdate(
            { username },
            {
                native_place,
                current_company,
                past_company,
                job_title,
                job_field,
                experience_years: experience_years === '' || experience_years == null ? null : Number(experience_years),
                expertise,
                location,
                linkedin_url,
                phone_number,
                profile_picture_url,
                registration_status: 'Completed',
            }
        );
        if (!updated) return res.status(404).json({ error: 'User not found.' });
        res.status(200).json({ message: 'Profile updated successfully! Welcome to your dashboard.' });
    } catch (error) {
        if (isDuplicateError(error)) {
            return res.status(400).json({ error: 'That phone number or LinkedIn URL is already in use.' });
        }
        console.error('Profile Update Error:', error);
        res.status(500).json({ error: 'Internal server error while updating profile.' });
    }
});

// ==========================================
//        CHAT & MESSAGING ROUTES
// ==========================================
async function lookupNameByEmail(email) {
    const clean = String(email || '').toLowerCase();
    for (const Model of [AlumniUser, StudentUser, FacultyUser, AdminUser]) {
        const doc = await Model.findOne({ email: clean }).select('full_name admin_username').lean();
        if (doc) return doc.full_name || doc.admin_username || email;
    }
    return email;
}

app.post('/api/messages/send', authenticateToken, async (req, res) => {
    const sender_email = String(req.user.email || '').toLowerCase();
    const receiver_email = String(req.body.receiver_email || '').toLowerCase();
    const { message_text } = req.body;

    if (!sender_email || !receiver_email || !message_text) {
        return res.status(400).json({ error: 'Sender, receiver, and message text are required.' });
    }
    if (sender_email === receiver_email) {
        return res.status(400).json({ error: 'You cannot send a message to yourself.' });
    }
    try {
        await Message.create({ sender_email, receiver_email, message_text });
        res.status(201).json({ message: 'Message sent successfully!' });
    } catch (error) {
        console.error('Send Message Error:', error);
        res.status(500).json({ error: 'Internal server error while sending message.' });
    }
});

app.get('/api/messages/lookup-name/:email', authenticateToken, async (req, res) => {
    try {
        const name = await lookupNameByEmail(req.params.email);
        res.status(200).json({ name });
    } catch (error) {
        console.error('Lookup Name Error:', error);
        res.status(500).json({ error: 'Internal server error while looking up name.' });
    }
});

app.get('/api/profile/by-email/:email', authenticateToken, async (req, res) => {
    const myEmail = String(req.user.email || '').toLowerCase();
    const otherEmail = String(req.params.email || '').toLowerCase();

    try {
        const hist = await Message.findOne({
            $or: [
                { sender_email: myEmail, receiver_email: otherEmail },
                { sender_email: otherEmail, receiver_email: myEmail },
            ],
        }).lean();
        const hasHistory = Boolean(hist);
        const forbidden = () => res.status(403).json({ error: 'You can only view profiles of people you have messaged.' });

        const alumni = await AlumniUser.findOne({ email: otherEmail }).lean();
        if (alumni) {
            const isPublic = alumni.is_active && alumni.registration_status === 'Completed';
            if (!isPublic && !hasHistory) return forbidden();
            const { password_hash, is_active, registration_status, ...profile } = alumni;
            return res.status(200).json({ data: { role: 'Alumni', ...profile, alumni_id: String(alumni._id) } });
        }

        if (!hasHistory) return forbidden();

        const student = await StudentUser.findOne({ email: otherEmail }).select('-password_hash').lean();
        if (student) return res.status(200).json({ data: { role: 'Student', ...student } });

        const faculty = await FacultyUser.findOne({ email: otherEmail }).select('-password_hash').lean();
        if (faculty) return res.status(200).json({ data: { role: 'Faculty', ...faculty } });

        const admin = await AdminUser.findOne({ email: otherEmail }).select('-password_hash').lean();
        if (admin) {
            return res.status(200).json({
                data: {
                    role: admin.role,
                    full_name: admin.full_name || admin.admin_username,
                    email: admin.email,
                    department: admin.department,
                },
            });
        }

        return res.status(404).json({ error: 'Profile not found.' });
    } catch (error) {
        console.error('Profile By Email Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching profile.' });
    }
});

app.get('/api/messages/inbox', authenticateToken, async (req, res) => {
    const myEmail = String(req.user.email || '').toLowerCase();
    try {
        const rows = await Message.aggregate([
            { $match: { $or: [{ sender_email: myEmail }, { receiver_email: myEmail }] } },
            { $sort: { created_at: -1 } },
            {
                $addFields: {
                    other_email: {
                        $cond: [{ $eq: ['$sender_email', myEmail] }, '$receiver_email', '$sender_email'],
                    },
                    is_unread_for_me: {
                        $cond: [
                            { $and: [{ $eq: ['$receiver_email', myEmail] }, { $eq: ['$is_read', false] }] },
                            1,
                            0,
                        ],
                    },
                },
            },
            {
                $group: {
                    _id: '$other_email',
                    last_message: { $first: '$message_text' },
                    last_message_at: { $first: '$created_at' },
                    unread_count: { $sum: '$is_unread_for_me' },
                },
            },
            { $sort: { last_message_at: -1 } },
        ]);

        const enriched = await Promise.all(
            rows.map(async (r) => ({
                other_email: r._id,
                last_message: r.last_message,
                last_message_at: r.last_message_at,
                unread_count: r.unread_count,
                name: await lookupNameByEmail(r._id),
            }))
        );
        res.status(200).json({ data: enriched });
    } catch (error) {
        console.error('Fetch Inbox Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching inbox.' });
    }
});

app.get('/api/messages/conversation', authenticateToken, async (req, res) => {
    const otherEmail = String(req.query.with || '').toLowerCase();
    const myEmail = String(req.user.email || '').toLowerCase();
    if (!otherEmail) return res.status(400).json({ error: "The other participant's email is required." });

    try {
        const docs = await Message.find({
            $or: [
                { sender_email: myEmail, receiver_email: otherEmail },
                { sender_email: otherEmail, receiver_email: myEmail },
            ],
        })
            .sort({ created_at: 1 })
            .lean();

        await Message.updateMany(
            { sender_email: otherEmail, receiver_email: myEmail, is_read: false },
            { $set: { is_read: true } }
        );

        res.status(200).json({
            message: 'Conversation fetched successfully.',
            data: docs.map(d => ({ ...d, message_id: String(d._id) })),
        });
    } catch (error) {
        console.error('Fetch Conversation Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching conversation.' });
    }
});

// ==========================================
//        EVENTS HUB & TARGETED ALERTS
// ==========================================
const ROLE_ALLOWED_POST_TYPES = {
    'Main Admin': ['Event', 'Achievement'],
    'Department Admin': ['Event', 'Achievement'],
    Alumni: ['Job', 'Internship', 'Achievement'],
    Student: ['Achievement'],
    Faculty: ['Achievement'],
};

function todayYMD() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

async function getUserTargetingProfile(reqUser) {
    const profile = {
        role: reqUser.role,
        email: reqUser.email || '',
        department: reqUser.department || null,
        year: null,
        location: null,
        job_field: null,
    };

    if (reqUser.role === 'Alumni' && isValidObjectId(reqUser.id)) {
        const doc = await AlumniUser.findById(reqUser.id).lean();
        if (doc) {
            profile.department = doc.department || profile.department;
            profile.year = doc.batch_year ? Number(doc.batch_year) : null;
            profile.location = doc.location || null;
            profile.job_field = doc.job_field || null;
        }
    } else if (reqUser.role === 'Student' && isValidObjectId(reqUser.id)) {
        const doc = await StudentUser.findById(reqUser.id).lean();
        if (doc) {
            profile.department = doc.department || profile.department;
            profile.year = doc.graduation_year ? Number(doc.graduation_year) : null;
        }
    } else if (reqUser.role === 'Faculty' && isValidObjectId(reqUser.id)) {
        const doc = await FacultyUser.findById(reqUser.id).lean();
        if (doc) profile.department = doc.department || profile.department;
    }
    return profile;
}

function eventMatchesUser(ev, profile) {
    if (profile.role !== 'Main Admin' && profile.role !== 'Department Admin') {
        if (ev.target_role && ev.target_role !== 'All' && ev.target_role !== profile.role) return false;
    }
    if (ev.target_department) {
        if (!profile.department || normalizeDepartment(ev.target_department) !== normalizeDepartment(profile.department)) return false;
    }
    if (ev.target_year !== null && ev.target_year !== undefined) {
        if (!profile.year || Number(ev.target_year) !== Number(profile.year)) return false;
    }
    if (ev.target_location) {
        if (!profile.location || !String(profile.location).toLowerCase().includes(String(ev.target_location).trim().toLowerCase())) return false;
    }
    if (ev.target_job_field) {
        if (!profile.job_field || !String(profile.job_field).toLowerCase().includes(String(ev.target_job_field).trim().toLowerCase())) return false;
    }
    return true;
}

app.post('/api/events', authenticateToken, async (req, res) => {
    const allowedTypes = ROLE_ALLOWED_POST_TYPES[req.user.role];
    if (!allowedTypes) {
        return res.status(403).json({ error: 'Access Denied: Your role cannot create posts here.' });
    }

    const isAdmin = req.user.role === 'Main Admin' || req.user.role === 'Department Admin';
    const isAlumni = req.user.role === 'Alumni';

    const {
        title, description, event_date, location, event_type, apply_link,
        target_role, target_department, target_year, target_location, target_job_field,
    } = req.body;

    if (!title || !event_date || !location || !event_type) {
        return res.status(400).json({ error: 'Title, date, location, and type are required.' });
    }
    if (!allowedTypes.includes(event_type)) {
        return res.status(403).json({
            error: `${req.user.role} can only post: ${allowedTypes.join(', ')}.`,
        });
    }

    let cleanLink = null;
    if (apply_link && apply_link.trim()) {
        cleanLink = apply_link.trim();
        if (!/^https?:\/\//i.test(cleanLink)) {
            return res.status(400).json({ error: 'Apply link must start with http:// or https://' });
        }
    }

    const allowedTargetRoles = ['All', 'Student', 'Alumni', 'Faculty'];
    const parsedYear = target_year !== undefined && target_year !== null && String(target_year).trim() !== ''
        ? Number(target_year)
        : null;

    const postedByRole = isAdmin ? 'Admin' : isAlumni ? 'Alumni' : req.user.role;

    try {
        const Poster = { Student: StudentUser, Faculty: FacultyUser }[req.user.role];
        const poster = Poster ? await Poster.findById(req.user.id).select('full_name').lean() : null;

        await Event.create({
            posted_by_name: poster?.full_name || null,
            title,
            description: description || null,
            event_date,
            location,
            event_type,
            apply_link: cleanLink,
            posted_by_role: postedByRole,
            posted_by_admin_id: isAdmin && isValidObjectId(req.user.id) ? req.user.id : null,
            posted_by_alumni_id: isAlumni && isValidObjectId(req.user.id) ? req.user.id : null,
            target_role: allowedTargetRoles.includes(target_role) ? target_role : 'All',
            target_department: target_department && String(target_department).trim() ? normalizeDepartment(target_department) : null,
            target_year: parsedYear && !Number.isNaN(parsedYear) ? parsedYear : null,
            target_location: target_location && String(target_location).trim() ? String(target_location).trim() : null,
            target_job_field: target_job_field && String(target_job_field).trim() ? String(target_job_field).trim() : null,
        });

        res.status(201).json({
            message: event_type === 'Achievement'
                ? 'Achievement posted! Matching users will see a notification on their Home page.'
                : isAlumni
                ? 'Opening posted! Matching users will see a notification on their Home page.'
                : 'Event posted! Matching users will see a notification on their Home page.',
        });
    } catch (error) {
        console.error('Create Event Error:', error);
        res.status(500).json({ error: 'Internal server error while creating event.' });
    }
});

app.get('/api/events', authenticateToken, async (req, res) => {
    try {
        const rows = await Event.find({ event_date: { $gte: todayYMD() } })
            .populate('posted_by_alumni_id', 'full_name email current_company job_title')
            .populate('posted_by_admin_id', 'full_name admin_username email')
            .sort({ event_date: 1 })
            .lean();

        const isAdminViewer = req.user.role === 'Main Admin' || req.user.role === 'Department Admin';
        const data = rows.map((ev) => {
            const al = ev.posted_by_alumni_id;
            const ad = ev.posted_by_admin_id;
            const adminId = ad ? String(ad._id) : null;
            const alumniId = al ? String(al._id) : null;

            const isOwner =
                (ev.posted_by_role === 'Admin' && isAdminViewer && adminId === String(req.user.id)) ||
                (ev.posted_by_role === 'Alumni' && req.user.role === 'Alumni' && alumniId === String(req.user.id));

            return {
                event_id: String(ev._id),
                title: ev.title,
                description: ev.description,
                event_date: ev.event_date,
                location: ev.location,
                event_type: ev.event_type,
                apply_link: ev.apply_link,
                posted_by_role: ev.posted_by_role,
                target_role: ev.target_role,
                target_department: ev.target_department,
                target_year: ev.target_year,
                target_location: ev.target_location,
                target_job_field: ev.target_job_field,
                posted_by_name: (al && al.full_name) || (ad && (ad.full_name || ad.admin_username)) || ev.posted_by_name || 'Former member',
                poster_email: (al && al.email) || (ad && ad.email) || null,
                poster_company: al ? al.current_company : null,
                poster_job_title: al ? al.job_title : null,
                can_delete: req.user.role === 'Main Admin' || isOwner,
            };
        });

        res.status(200).json({ message: 'Events fetched successfully.', count: data.length, data });
    } catch (error) {
        console.error('Fetch Events Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching events.' });
    }
});

app.get('/api/events/home-notifications', authenticateToken, async (req, res) => {
    try {
        const profile = await getUserTargetingProfile(req.user);
        const userEmail = String(req.user.email || '').toLowerCase();

        const dismissed = await DismissedEventAlert.find({ user_email: userEmail }).select('event_id').lean();
        const dismissedIds = new Set(dismissed.map(d => String(d.event_id)));

        const rows = await Event.find({ event_date: { $gte: todayYMD() } })
            .populate('posted_by_alumni_id', 'full_name')
            .populate('posted_by_admin_id', 'full_name admin_username')
            .sort({ created_at: -1, event_date: 1 })
            .lean();

        const matched = rows
            .filter(ev => !dismissedIds.has(String(ev._id)))
            .map(ev => ({
                event_id: String(ev._id),
                title: ev.title,
                description: ev.description,
                event_date: ev.event_date,
                location: ev.location,
                event_type: ev.event_type,
                apply_link: ev.apply_link,
                posted_by_role: ev.posted_by_role,
                target_role: ev.target_role,
                target_department: ev.target_department,
                target_year: ev.target_year,
                target_location: ev.target_location,
                target_job_field: ev.target_job_field,
                posted_by_name:
                    (ev.posted_by_alumni_id && ev.posted_by_alumni_id.full_name) ||
                    (ev.posted_by_admin_id && (ev.posted_by_admin_id.full_name || ev.posted_by_admin_id.admin_username)) ||
                    'RIT Team',
            }))
            .filter(ev => eventMatchesUser(ev, profile));

        res.status(200).json({ count: matched.length, data: matched });
    } catch (error) {
        console.error('Home Notifications Error:', error);
        res.status(500).json({ error: 'Failed to fetch targeted notifications.' });
    }
});

app.post('/api/events/:event_id/dismiss-alert', authenticateToken, async (req, res) => {
    const { event_id } = req.params;
    if (!isValidObjectId(event_id)) return res.status(400).json({ error: 'Invalid event ID.' });
    try {
        await DismissedEventAlert.updateOne(
            { event_id, user_email: String(req.user.email || '').toLowerCase() },
            { $setOnInsert: { event_id, user_email: String(req.user.email || '').toLowerCase() } },
            { upsert: true }
        );
        res.status(200).json({ message: 'Notification dismissed.' });
    } catch (error) {
        console.error('Dismiss Alert Error:', error);
        res.status(500).json({ error: 'Failed to dismiss notification.' });
    }
});

app.delete('/api/events/:event_id', authenticateToken, async (req, res) => {
    const { event_id } = req.params;
    if (!isValidObjectId(event_id)) return res.status(404).json({ error: 'Event not found.' });
    try {
        const ev = await Event.findById(event_id).lean();
        if (!ev) return res.status(404).json({ error: 'Event not found.' });

        const isAdminUser = req.user.role === 'Main Admin' || req.user.role === 'Department Admin';
        const isOwner =
            (ev.posted_by_role === 'Admin' && isAdminUser && String(ev.posted_by_admin_id) === String(req.user.id)) ||
            (ev.posted_by_role === 'Alumni' && req.user.role === 'Alumni' && String(ev.posted_by_alumni_id) === String(req.user.id));

        if (req.user.role !== 'Main Admin' && !isOwner) {
            return res.status(403).json({ error: 'You can only delete posts you created.' });
        }

        await Event.findByIdAndDelete(event_id);
        res.status(200).json({ message: 'Post deleted successfully.' });
    } catch (error) {
        console.error('Delete Event Error:', error);
        res.status(500).json({ error: 'Internal server error while deleting event.' });
    }
});

// ==========================================
//        SHARED FEATURES (ALL USERS)
// ==========================================
app.get('/api/alumni/directory', async (req, res) => {
    const { search, department, batch_year, job_field, location, company_name } = req.query;
    const filter = { is_active: true, registration_status: 'Completed' };

    if (search) filter.full_name = { $regex: search, $options: 'i' };
    if (department) filter.department = department;
    if (batch_year) filter.batch_year = Number(batch_year);
    if (job_field) filter.job_field = job_field;
    if (location) filter.location = { $regex: location, $options: 'i' };
    if (company_name) filter.current_company = { $regex: company_name, $options: 'i' };

    try {
        const rows = await AlumniUser.find(filter).sort({ batch_year: -1 }).lean();
        const data = rows.map(a => ({
            alumni_id: String(a._id),
            full_name: a.full_name,
            department: a.department,
            batch_year: a.batch_year,
            current_company: a.current_company,
            job_title: a.job_title,
            job_field: a.job_field,
            experience_years: a.experience_years,
            expertise: a.expertise,
            location: a.location,
            linkedin_url: a.linkedin_url,
            profile_picture_url: a.profile_picture_url,
        }));
        res.status(200).json({ message: 'Alumni directory fetched successfully.', count: data.length, data });
    } catch (error) {
        console.error('Directory Search Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching directory.' });
    }
});

app.get('/api/alumni/profile/:id', async (req, res) => {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(404).json({ error: 'Alumni profile not found.' });
    try {
        const a = await AlumniUser.findById(id).select('-password_hash').lean();
        if (!a) return res.status(404).json({ error: 'Alumni profile not found.' });
        res.status(200).json({ message: 'Profile fetched successfully.', data: { ...a, alumni_id: String(a._id) } });
    } catch (error) {
        console.error('Fetch Profile Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching profile.' });
    }
});

app.get('/api/admin/sample-student-file', authenticateToken, (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') return res.status(403).json({ error: 'Access Denied.' });
    const sampleData = [
        { 'Full Name': 'Pruthvi Patil', 'PRN': 2410022, 'Department': 'CSIT', 'Graduation Year': 2028, 'Phone No.': 9922443355, 'College email': '2410022@ritindia.edu' },
    ];
    const ws = xlsx.utils.json_to_sheet(sampleData);
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, 'Students');
    const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename=student_bulk_upload_sample.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
});

app.get('/api/admin/sample-faculty-file', authenticateToken, (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') return res.status(403).json({ error: 'Access Denied.' });
    const sampleData = [
        { 'Full Name': 'Amol Adamuthe', 'PRN': 101, 'Department': 'Computer Science & Information Technology', 'Email Id': 'amol.adamuthe@example.com', 'Phone No.': 9922443355, 'Qualifications': 'PhD' },
    ];
    const ws = xlsx.utils.json_to_sheet(sampleData);
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, 'Faculty');
    const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename=faculty_bulk_upload_sample.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
});

app.put('/api/user/change-password', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Student' && req.user.role !== 'Faculty') return res.status(403).json({ error: 'Access Denied.' });
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: 'Current and new password are both required.' });
    }
    const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
        return res.status(400).json({
            error: 'New password must be at least 8 characters long, with 1 uppercase letter, 1 number, and 1 special character.',
        });
    }

    const Model = req.user.role === 'Student' ? StudentUser : FacultyUser;
    try {
        const user = await Model.findById(req.user.id);
        if (!user) return res.status(404).json({ error: 'User not found.' });
        if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
            return res.status(401).json({ error: 'Current password is incorrect.' });
        }
        user.password_hash = await bcrypt.hash(newPassword, 10);
        await user.save();
        res.status(200).json({ message: 'Password updated successfully.' });
    } catch (error) {
        console.error('User Password Change Error:', error);
        res.status(500).json({ error: 'Internal server error while updating password.' });
    }
});

app.get('/api/student/profile', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Student') return res.status(403).json({ error: 'Access Denied.' });
    try {
        const doc = await StudentUser.findById(req.user.id).select('-password_hash').lean();
        if (!doc) return res.status(404).json({ error: 'Student not found.' });
        res.status(200).json({ data: { ...doc, student_id: String(doc._id) } });
    } catch (error) {
        console.error('Error fetching student profile:', error);
        res.status(500).json({ error: 'Failed to fetch profile.' });
    }
});

app.put('/api/student/update-profile', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Student') return res.status(403).json({ error: 'Access Denied.' });
    const { headline, skills, phone_number } = req.body;
    try {
        await StudentUser.findByIdAndUpdate(req.user.id, {
            headline: headline || null,
            skills: skills || null,
            phone_number,
        });
        res.status(200).json({ message: 'Profile updated successfully.' });
    } catch (error) {
        console.error('Error updating student profile:', error);
        res.status(500).json({ error: 'Failed to update profile.' });
    }
});

app.get('/api/faculty/profile', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Faculty') return res.status(403).json({ error: 'Access Denied.' });
    try {
        const doc = await FacultyUser.findById(req.user.id).select('-password_hash').lean();
        if (!doc) return res.status(404).json({ error: 'Faculty member not found.' });
        res.status(200).json({ data: { ...doc, faculty_id: String(doc._id) } });
    } catch (error) {
        console.error('Error fetching faculty profile:', error);
        res.status(500).json({ error: 'Failed to fetch profile.' });
    }
});

app.put('/api/faculty/update-profile', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Faculty') return res.status(403).json({ error: 'Access Denied.' });
    const { qualifications, phone_number } = req.body;
    try {
        await FacultyUser.findByIdAndUpdate(req.user.id, {
            qualifications: qualifications || null,
            phone_number,
        });
        res.status(200).json({ message: 'Profile updated successfully.' });
    } catch (error) {
        console.error('Error updating faculty profile:', error);
        res.status(500).json({ error: 'Failed to update profile.' });
    }
});


app.get('/api/alumni/new-this-week', async (req, res) => {
    try {
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const rows = await AlumniUser.find({ is_active: true, created_at: { $gte: weekAgo } })
            .select('full_name department batch_year -_id')
            .sort({ created_at: -1 })
            .limit(10)
            .lean();
        res.json(rows);
    } catch (error) {
        console.error('New Alumni Error:', error);
        res.status(500).json({ error: 'Could not load new alumni.' });
    }
});

// ==========================================
//        HOMEPAGE STATISTICS ROUTE
// ==========================================
app.get('/api/stats', async (req, res) => {
    try {
        const [verifiedAlumni, students, events, alumniDepts, studentDepts, facultyDepts, adminDepts] =
            await Promise.all([
                AlumniUser.countDocuments({
                    is_active: true,
                    $or: [{ registration_status: 'Completed' }, { registration_status: null }],
                }),
                StudentUser.countDocuments({ is_active: true }),
                Event.countDocuments(),
                AlumniUser.distinct('department'),
                StudentUser.distinct('department'),
                FacultyUser.distinct('department'),
                AdminUser.distinct('department'),
            ]);

        const deptSet = new Set(
            [...alumniDepts, ...studentDepts, ...facultyDepts, ...adminDepts]
                .map(d => (d ? String(d).trim() : ''))
                .filter(Boolean)
        );

        res.status(200).json({
            verifiedAlumni,
            students,
            events,
            departments: deptSet.size > 0 ? deptSet.size : 9,
        });
    } catch (error) {
        console.error('Error fetching homepage stats:', error);
        res.status(500).json({ error: 'Failed to load homepage statistics.' });
    }
});

// ==========================================
//        START THE SERVER
// ==========================================
const PORT = process.env.PORT || 5000;
connectDB()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    })
    .catch((err) => {
        console.error('Failed to start server due to DB error:', err);
        process.exit(1);
    });
