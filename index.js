const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const multer = require('multer');
const csv = require('csv-parser');
const xlsx = require('xlsx');
const fs = require('fs');

// --- Helpers for parsing bulk-upload Excel sheets ---
// Reads a cell by trying several possible header spellings, tolerant of
// trailing spaces and case differences (e.g. 'PRN ', 'Gradution Year  ').
function getCell(row, candidates) {
    const keys = Object.keys(row);
    for (const key of keys) {
        const normalizedKey = key.trim().toLowerCase();
        if (candidates.includes(normalizedKey)) return row[key];
    }
    return undefined;
}

// Maps a full department name (as typically written in an Excel sheet) to
// the short department code used everywhere else in the app (CSE, CSIT, etc).
// Falls back to the raw value if nothing matches, rather than dropping the row.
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
require('dotenv').config();

const app = express();
const upload = multer({ dest: 'uploads/' });

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Database Connection Pool
const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test the Connection
db.getConnection((err, connection) => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        return;
    }
    console.log('Successfully connected to the MySQL database!');
    connection.release();
});

// ==========================================
//        JWT AUTHENTICATION MIDDLEWARE
// ==========================================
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

// ==========================================
//        EMAIL CONFIGURATION (NODEMAILER)
// ==========================================
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// --- BASIC HEALTH CHECK ROUTE ---
app.get('/', (req, res) => {
    res.send('Alumni Platform API is running');
});

// ==========================================
//        ALUMNI AUTHENTICATION ROUTES
// ==========================================

// 1. Alumni Registration Request (Goes to Pending DB)
app.post('/api/auth/alumni-request', (req, res) => {

    const { fullName, email, batchYear, department } = req.body;
    const query = `
        INSERT INTO pending_alumni_requests 
        (full_name, email, batch_year, department) 
        VALUES (?, ?, ?, ?)
    `;

    db.query(query, [fullName, email, batchYear, department], (err, result) => {
        if (err) {
            console.error('Error saving request:', err);
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ error: 'A request with this email already exists.' });
            }
            return res.status(500).json({ error: 'Database error while submitting request.' });
        }
        res.status(201).json({ message: 'Registration request sent to Admin for approval!' });
    });
});

// ==========================================
//        ADMIN ROUTES
// ==========================================

// 2a. Admin: Fetch Pending Alumni Requests
// Main Admin sees all pending requests. Department Admin sees only their own department's.
app.get('/api/admin/pending-alumni', authenticateToken, async (req, res) => {
    const dbPromise = db.promise();
    try {
        let rows;
        if (req.user.role === 'Main Admin') {
            [rows] = await dbPromise.query(
                'SELECT * FROM pending_alumni_requests ORDER BY created_at DESC'
            );
        } else {
            [rows] = await dbPromise.query(
                'SELECT * FROM pending_alumni_requests WHERE department = ? ORDER BY created_at DESC',
                [req.user.department]
            );
        }
        res.status(200).json(rows);
    } catch (error) {
        console.error('Fetch Pending Alumni Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching requests.' });
    }
});

// 2b. Admin Rejects Alumni Request
app.post('/api/admin/reject-alumni/:request_id', authenticateToken, async (req, res) => {
    const requestId = req.params.request_id;
    const dbPromise = db.promise();
    try {
        const [result] = await dbPromise.query(
            'DELETE FROM pending_alumni_requests WHERE request_id = ?',
            [requestId]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Pending request not found.' });
        }
        res.status(200).json({ message: 'Alumni request rejected and removed.' });
    } catch (error) {
        console.error('Reject Alumni Error:', error);
        res.status(500).json({ error: 'Internal server error during rejection.' });
    }
});

// 2c. Admin Approves Alumni Request
app.post('/api/admin/approve-alumni/:request_id', authenticateToken, async (req, res) => {
    const requestId = req.params.request_id;
    const dbPromise = db.promise();

    try {
        const [requests] = await dbPromise.query('SELECT * FROM pending_alumni_requests WHERE request_id = ?', [requestId]);

        if (requests.length === 0) {
            return res.status(404).json({ error: 'Pending request not found.' });
        }
        const requestData = requests[0];

        const firstName = requestData.full_name.split(' ')[0].toLowerCase();
        const generatedUsername = `${firstName}${requestData.batch_year}`;
        const tempPassword = Math.random().toString(36).slice(-5) + "A1!";

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(tempPassword, salt);

        const insertQuery = `
            INSERT INTO alumni_users 
            (full_name, email, batch_year, department, username, password_hash, is_first_login) 
            VALUES (?, ?, ?, ?, ?, ?, true)
        `;
        await dbPromise.query(insertQuery, [
            requestData.full_name,
            requestData.email,
            requestData.batch_year,
            requestData.department,
            generatedUsername,
            hashedPassword
        ]);

        await dbPromise.query('DELETE FROM pending_alumni_requests WHERE request_id = ?', [requestId]);

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: requestData.email,
            subject: 'Welcome to AlumniBridge - Your Login Credentials',
            text: `Hello ${requestData.full_name},\n\nYour alumni registration has been approved by the Admin!\n\nHere are your login credentials:\nUsername: ${generatedUsername}\nTemporary Password: ${tempPassword}\n\nPlease log in to the portal. You will be required to change your password and update your profile upon your first login.\n\nWelcome to the network!`,
        };

        transporter.sendMail(mailOptions, (error, info) => {
            if (error) {
                console.error('Email error:', error);
                return res.status(500).json({ error: 'User approved, but failed to send email.' });
            }
            res.status(200).json({ message: 'Alumni approved, moved to database, and email sent successfully!' });
        });

    } catch (error) {
        console.error('Admin Approval Error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'An official alumni account with this email or username already exists.' });
        }
        res.status(500).json({ error: 'Internal server error during approval.' });
    }
});

// ==========================================
//        ADMIN USER MANAGEMENT ROUTES
// ==========================================

// 3. Admin: Add Single Student
app.post('/api/admin/add-student', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const { prn, full_name, phone_number, department, email, graduation_year } = req.body;
    const dbPromise = db.promise();

    try {
        const defaultPassword = String(prn);
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(defaultPassword, salt);

        const insertQuery = `
            INSERT INTO student_users 
            (prn, full_name, phone_number, department, email, graduation_year, password_hash) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        await dbPromise.query(insertQuery, [
            prn, full_name, phone_number, department, email, graduation_year, hashedPassword
        ]);

        res.status(201).json({
            message: 'Student added successfully!',
            default_credentials: { email: email, password: defaultPassword }
        });

    } catch (error) {
        console.error('Error adding student:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'A student with this PRN or Email already exists.' });
        }
        res.status(500).json({ error: 'Internal server error while adding student.' });
    }
});

// 4. Admin: Add Single Faculty
app.post('/api/admin/add-faculty', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const { prn, full_name, phone_number, department, email, qualifications } = req.body;
    const dbPromise = db.promise();

    try {
        const defaultPassword = String(prn);
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(defaultPassword, salt);

        const insertQuery = `
            INSERT INTO faculty_users 
            (prn, full_name, phone_number, department, email, qualifications, password_hash) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        await dbPromise.query(insertQuery, [
            prn, full_name, phone_number, department, email, qualifications, hashedPassword
        ]);

        res.status(201).json({
            message: 'Faculty added successfully!',
            default_credentials: { email: email, password: defaultPassword }
        });

    } catch (error) {
        console.error('Error adding faculty:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'A faculty member with this PRN or Email already exists.' });
        }
        res.status(500).json({ error: 'Internal server error while adding faculty.' });
    }
});

// 5. Admin: Bulk Upload Students from Excel (.xlsx)
app.post('/api/admin/bulk-upload-students', authenticateToken, upload.single('file'), async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded.' });
    }

    const dbPromise = db.promise();

    try {
        const workbook = xlsx.readFile(req.file.path);
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });

        const insertData = [];

        for (const row of rows) {
            const fullName = String(getCell(row, ['full name']) || '').trim();
            const email = String(getCell(row, ['college email', 'email']) || '').trim();
            const prnRaw = getCell(row, ['prn']);
            if (!fullName || !email || prnRaw === undefined || prnRaw === '') continue;

            const department = String(getCell(row, ['department']) || '').trim();
            const graduationYear = getCell(row, ['graduation year', 'gradution year']);
            const phoneNumber = String(getCell(row, ['phone no.', 'phone no', 'phone number']) || '').trim();

            const prn = String(prnRaw).trim();
            const defaultPassword = prn;

            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(defaultPassword, salt);

            insertData.push([prn, fullName, phoneNumber, department, email, graduationYear, hashedPassword]);
        }

        if (insertData.length === 0) {
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ error: 'No valid rows found in the file. Check that column headers include: Full Name, PRN, Department, Graduation Year, Phone No., College email.' });
        }

        const insertQuery = `
            INSERT INTO student_users 
            (prn, full_name, phone_number, department, email, graduation_year, password_hash) 
            VALUES ?
        `;

        await dbPromise.query(insertQuery, [insertData]);
        fs.unlinkSync(req.file.path);

        res.status(201).json({
            message: `Bulk upload successful! ${insertData.length} students added to the database.`
        });

    } catch (error) {
        console.error('Bulk Upload Error:', error);
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Upload failed: A PRN or Email in the file already exists.' });
        }
        res.status(500).json({ error: 'Internal server error during bulk upload.' });
    }
});

// 6. Admin: Bulk Upload Faculty from Excel (.xlsx)
app.post('/api/admin/bulk-upload-faculty', authenticateToken, upload.single('file'), async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded.' });
    }

    const dbPromise = db.promise();

    try {
        const workbook = xlsx.readFile(req.file.path);
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });

        const insertData = [];

        for (const row of rows) {
            const fullName = String(getCell(row, ['full name']) || '').trim();
            const email = String(getCell(row, ['email id', 'email']) || '').trim();
            const prnRaw = getCell(row, ['prn']);
            if (!fullName || !email || prnRaw === undefined || prnRaw === '') continue;

            const department = normalizeDepartment(getCell(row, ['department']));
            const phoneNumber = String(getCell(row, ['phone no.', 'phone no', 'phone number']) || '').trim();
            const qualifications = String(getCell(row, ['qualifications']) || '').trim();

            const prn = String(prnRaw).trim();
            const defaultPassword = prn;

            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(defaultPassword, salt);

            insertData.push([prn, fullName, phoneNumber, department, email, qualifications, hashedPassword]);
        }

        if (insertData.length === 0) {
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ error: 'No valid rows found in the file. Check that column headers include: Full Name, PRN, Department, Email Id, Phone No., Qualifications.' });
        }

        const insertQuery = `
            INSERT INTO faculty_users 
            (prn, full_name, phone_number, department, email, qualifications, password_hash) 
            VALUES ?
        `;

        await dbPromise.query(insertQuery, [insertData]);
        fs.unlinkSync(req.file.path);

        res.status(201).json({
            message: `Bulk upload successful! ${insertData.length} faculty members added to the database.`
        });

    } catch (error) {
        console.error('Bulk Upload Error:', error);
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Upload failed: A PRN or Email in the file already exists.' });
        }
        res.status(500).json({ error: 'Internal server error during bulk upload.' });
    }
});

// 7. Admin: Remove a Student
app.delete('/api/admin/remove-student/:email', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const studentEmail = req.params.email;
    const dbPromise = db.promise();

    try {
        const deleteQuery = 'DELETE FROM student_users WHERE email = ?';
        const [result] = await dbPromise.query(deleteQuery, [studentEmail]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Student not found with that email.' });
        }

        res.status(200).json({ message: 'Student removed successfully.' });
    } catch (error) {
        console.error('Error removing student:', error);
        res.status(500).json({ error: 'Internal server error while removing student.' });
    }
});

// 8. Admin: Remove a Faculty Member
app.delete('/api/admin/remove-faculty/:email', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const facultyEmail = req.params.email;
    const dbPromise = db.promise();

    try {
        const deleteQuery = 'DELETE FROM faculty_users WHERE email = ?';
        const [result] = await dbPromise.query(deleteQuery, [facultyEmail]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Faculty member not found with that email.' });
        }

        res.status(200).json({ message: 'Faculty member removed successfully.' });
    } catch (error) {
        console.error('Error removing faculty:', error);
        res.status(500).json({ error: 'Internal server error while removing faculty.' });
    }
});

// ==========================================
//    MAIN ADMIN: CREATE DEPARTMENT ADMIN
// ==========================================
app.post('/api/admins/create-dept-admin', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin') {
        return res.status(403).json({
            error: "Access Denied: Only the Main Admin can create new Department Admins."
        });
    }

    const { new_password, target_department, full_name, email } = req.body;
    const dbPromise = db.promise();

    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(new_password, salt);

        const query = `
            INSERT INTO admin_users (admin_username, full_name, email, password_hash, role, department) 
            VALUES (?, ?, ?, ?, 'Department Admin', ?)
        `;

        await dbPromise.query(query, [email, full_name, email, hashedPassword, target_department]);

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'You have been registered as a Department Admin - AlumniBridge',
            text: `Hello ${full_name},\n\nYou have been registered as the Department Admin for ${target_department} on AlumniBridge.\n\nHere are your login credentials:\nUsername (your email): ${email}\nTemporary Password: ${new_password}\n\nPlease log in and change your password as soon as possible.\n\nWelcome to the team!`
        };
        transporter.sendMail(mailOptions, (mailErr) => {
            if (mailErr) console.error('Dept Admin welcome email failed:', mailErr);
        });

        res.status(201).json({
            message: `Successfully created Department Admin for ${target_department}! A welcome email has been sent to ${email}.`
        });

    } catch (error) {
        console.error('Error creating Dept Admin:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'An admin with this email already exists.' });
        }
        res.status(500).json({ error: "Failed to create Department Admin in the database." });
    }
});

// 2b. Main Admin: Check if an email is already a registered admin (live duplicate check)
app.get('/api/admins/check-email/:email', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin') {
        return res.status(403).json({ error: "Access Denied." });
    }
    const dbPromise = db.promise();
    try {
        const [rows] = await dbPromise.query(
            `SELECT admin_id, full_name, email, department, role FROM admin_users WHERE email = ?`,
            [req.params.email]
        );
        if (rows.length === 0) {
            return res.status(200).json({ exists: false });
        }
        res.status(200).json({ exists: true, admin: rows[0] });
    } catch (error) {
        console.error('Error checking email:', error);
        res.status(500).json({ error: "Failed to check email." });
    }
});

// 3a. Main Admin: List all Department Admins
app.get('/api/admins/dept-admins', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin') {
        return res.status(403).json({ error: "Access Denied: Only the Main Admin can view this list." });
    }
    const dbPromise = db.promise();
    try {
        const [rows] = await dbPromise.query(
            `SELECT admin_id, full_name, email, admin_username, department 
             FROM admin_users WHERE role = 'Department Admin' ORDER BY department, admin_username`
        );
        res.status(200).json(rows);
    } catch (error) {
        console.error('Error fetching Dept Admins:', error);
        res.status(500).json({ error: "Failed to fetch Department Admins." });
    }
});

// 3b. Main Admin: Remove a Department Admin
app.delete('/api/admins/dept-admin/:admin_id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin') {
        return res.status(403).json({ error: "Access Denied: Only the Main Admin can remove admins." });
    }
    const { admin_id } = req.params;
    const dbPromise = db.promise();
    try {
        const [rows] = await dbPromise.query(
            `SELECT admin_id, full_name, email, department FROM admin_users WHERE admin_id = ? AND role = 'Department Admin'`,
            [admin_id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Department Admin not found.' });
        }
        const admin = rows[0];

        await dbPromise.query(
            `INSERT INTO dept_admin_history (original_admin_id, full_name, email, department, removed_by_admin_id)
             VALUES (?, ?, ?, ?, ?)`,
            [admin.admin_id, admin.full_name, admin.email, admin.department, req.user.id]
        );

        await dbPromise.query(
            `DELETE FROM admin_users WHERE admin_id = ? AND role = 'Department Admin'`,
            [admin_id]
        );

        res.status(200).json({ message: 'Department Admin removed and archived to history.' });
    } catch (error) {
        console.error('Error removing Dept Admin:', error);
        res.status(500).json({ error: "Failed to remove Department Admin." });
    }
});

// 3b2. Main Admin: View the history of removed Department Admins, department-wise
app.get('/api/admins/dept-admin-history', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin') {
        return res.status(403).json({ error: "Access Denied." });
    }
    const dbPromise = db.promise();
    try {
        const [rows] = await dbPromise.query(
            `SELECT history_id, full_name, email, department, removed_at 
             FROM dept_admin_history ORDER BY department, removed_at DESC`
        );
        res.status(200).json(rows);
    } catch (error) {
        console.error('Error fetching admin history:', error);
        res.status(500).json({ error: "Failed to fetch admin history." });
    }
});

// 3c. Any Admin (Main or Department): Fetch own profile
app.get('/api/admin/profile', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: "Access Denied." });
    }
    const dbPromise = db.promise();
    try {
        const [rows] = await dbPromise.query(
            `SELECT admin_id, full_name, email, contact_number, admin_username, role, department, created_at 
             FROM admin_users WHERE admin_id = ?`,
            [req.user.id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Admin not found.' });
        }
        res.status(200).json({ data: rows[0] });
    } catch (error) {
        console.error('Error fetching admin profile:', error);
        res.status(500).json({ error: "Failed to fetch admin profile." });
    }
});

// 3d. Any Admin (Main or Department): Update own profile (name/email/contact only)
app.put('/api/admin/update-profile', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: "Access Denied." });
    }
    const { full_name, email, contact_number } = req.body;
    const dbPromise = db.promise();
    try {
        await dbPromise.query(
            `UPDATE admin_users SET full_name = ?, email = ?, contact_number = ? WHERE admin_id = ?`,
            [full_name, email, contact_number, req.user.id]
        );
        res.status(200).json({ message: 'Profile updated successfully.' });
    } catch (error) {
        console.error('Error updating admin profile:', error);
        res.status(500).json({ error: "Failed to update admin profile." });
    }
});

// ==========================================
//        UNIVERSAL LOGIN ROUTE
// ==========================================

app.post('/api/auth/login', async (req, res) => {
    const { username, password, role } = req.body;
    const dbPromise = db.promise();

    try {
        if (role === 'Alumni') {
            const [users] = await dbPromise.query('SELECT * FROM alumni_users WHERE username = ?', [username]);
            if (users.length === 0) return res.status(401).json({ error: 'Invalid username or password.' });

            const user = users[0];
            const isMatch = await bcrypt.compare(password, user.password_hash);
            if (!isMatch) return res.status(401).json({ error: 'Invalid username or password.' });

            const token = jwt.sign({ id: user.alumni_id, role: 'Alumni', email: user.email }, process.env.JWT_SECRET, { expiresIn: '24h' });

            if (user.is_first_login) {
                return res.status(200).json({
                    message: 'First login detected. Mandatory password change required.',
                    token, isFirstLogin: true, user: { id: user.alumni_id, username: user.username, name: user.full_name, email: user.email, role: 'Alumni' }
                });
            }
            return res.status(200).json({
                message: 'Login successful!',
                token, isFirstLogin: false, user: { id: user.alumni_id, username: user.username, name: user.full_name, email: user.email, role: 'Alumni' }
            });
        }

        else if (role === 'Student') {
            const [users] = await dbPromise.query('SELECT * FROM student_users WHERE prn = ?', [username]);
            if (users.length === 0) return res.status(401).json({ error: 'Invalid PRN or password.' });

            const user = users[0];
            const isMatch = await bcrypt.compare(password, user.password_hash);
            if (!isMatch) return res.status(401).json({ error: 'Invalid PRN or password.' });

            const token = jwt.sign({ id: user.student_id, role: 'Student', email: user.email }, process.env.JWT_SECRET, { expiresIn: '24h' });
            return res.status(200).json({
                message: 'Login successful!',
                token, user: { id: user.student_id, prn: user.prn, name: user.full_name, email: user.email, department: user.department, role: 'Student' }
            });
        }

        else if (role === 'Faculty') {
            const [users] = await dbPromise.query('SELECT * FROM faculty_users WHERE prn = ?', [username]);
            if (users.length === 0) return res.status(401).json({ error: 'Invalid PRN or password.' });

            const user = users[0];
            const isMatch = await bcrypt.compare(password, user.password_hash);
            if (!isMatch) return res.status(401).json({ error: 'Invalid PRN or password.' });

            const token = jwt.sign({ id: user.faculty_id, role: 'Faculty', email: user.email }, process.env.JWT_SECRET, { expiresIn: '24h' });
            return res.status(200).json({
                message: 'Login successful!',
                token, user: { id: user.faculty_id, prn: user.prn, name: user.full_name, email: user.email, department: user.department, role: 'Faculty' }
            });
        }

        else if (role === 'Admin') {
            const [admins] = await dbPromise.query('SELECT * FROM admin_users WHERE admin_username = ?', [username]);

            if (admins.length === 0) {
                return res.status(401).json({ error: 'Admin account not found.' });
            }

            const adminUser = admins[0];
            const isMatch = await bcrypt.compare(password, adminUser.password_hash);

            if (!isMatch) {
                return res.status(401).json({ error: 'Invalid Admin credentials.' });
            }

            const token = jwt.sign({
                id: adminUser.admin_id,
                role: adminUser.role,
                department: adminUser.department,
                email: adminUser.email
            }, process.env.JWT_SECRET, { expiresIn: '24h' });

            return res.status(200).json({
                message: `${adminUser.role} Login successful!`,
                token,
                user: {
                    username: adminUser.admin_username,
                    role: adminUser.role,
                    department: adminUser.department,
                    email: adminUser.email
                }
            });
        }

        else {
            return res.status(400).json({ error: 'Invalid role provided.' });
        }

    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ error: 'Internal server error during login.' });
    }
});

// ==========================================
//        FIRST-TIME LOGIN ROUTES
// ==========================================

app.post('/api/auth/change-password', async (req, res) => {
    const { username, newPassword } = req.body;
    const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    if (!passwordRegex.test(newPassword)) {
        return res.status(400).json({
            error: 'Password must be at least 8 characters long, contain 1 uppercase letter, 1 number, and 1 special character.'
        });
    }

    try {
        const dbPromise = db.promise();
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        const updateQuery = `
            UPDATE alumni_users 
            SET password_hash = ?, is_first_login = FALSE 
            WHERE username = ?
        `;

        const [result] = await dbPromise.query(updateQuery, [hashedPassword, username]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }

        res.status(200).json({ message: 'Password updated successfully! Please proceed to complete your profile.' });

    } catch (error) {
        console.error('Password Change Error:', error);
        res.status(500).json({ error: 'Internal server error while updating password.' });
    }
});

app.put('/api/alumni/update-profile', async (req, res) => {
    const {
        username, native_place, current_company, past_company,
        job_title, job_field, experience_years, expertise,
        location, linkedin_url, phone_number, profile_picture_url
    } = req.body;

    try {
        const dbPromise = db.promise();

        const updateQuery = `
            UPDATE alumni_users 
            SET native_place = ?, current_company = ?, past_company = ?, 
                job_title = ?, job_field = ?, experience_years = ?, 
                expertise = ?, location = ?, linkedin_url = ?, 
                phone_number = ?, profile_picture_url = ?, registration_status = 'Completed'
            WHERE username = ?
        `;

        const [result] = await dbPromise.query(updateQuery, [
            native_place, current_company, past_company,
            job_title, job_field, experience_years,
            expertise, location, linkedin_url,
            phone_number, profile_picture_url, username
        ]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }

        res.status(200).json({ message: 'Profile updated successfully! Welcome to your dashboard.' });

    } catch (error) {
        console.error('Profile Update Error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'That phone number or LinkedIn URL is already in use.' });
        }
        res.status(500).json({ error: 'Internal server error while updating profile.' });
    }
});

// ==========================================
//        CHAT & MESSAGING ROUTES
// ==========================================

app.post('/api/messages/send', authenticateToken, async (req, res) => {
    const sender_email = req.user.email;
    const { receiver_email, message_text } = req.body;
    const dbPromise = db.promise();

    try {
        if (!sender_email || !receiver_email || !message_text) {
            return res.status(400).json({ error: 'Sender, receiver, and message text are required.' });
        }

        if (String(sender_email).trim().toLowerCase() === String(receiver_email).trim().toLowerCase()) {
            return res.status(400).json({ error: 'You cannot send a message to yourself.' });
        }

        const insertQuery = `
            INSERT INTO messages (sender_email, receiver_email, message_text) 
            VALUES (?, ?, ?)
        `;

        await dbPromise.query(insertQuery, [sender_email, receiver_email, message_text]);
        res.status(201).json({ message: 'Message sent successfully!' });

    } catch (error) {
        console.error('Send Message Error:', error);
        res.status(500).json({ error: 'Internal server error while sending message.' });
    }
});

async function lookupNameByEmail(dbPromise, email) {
    const queries = [
        `SELECT full_name FROM alumni_users WHERE email = ?`,
        `SELECT full_name FROM student_users WHERE email = ?`,
        `SELECT full_name FROM faculty_users WHERE email = ?`,
        `SELECT full_name FROM admin_users WHERE email = ?`,
    ];
    for (const q of queries) {
        const [rows] = await dbPromise.query(q, [email]);
        if (rows.length > 0 && rows[0].full_name) return rows[0].full_name;
    }
    return email;
}

app.get('/api/messages/lookup-name/:email', authenticateToken, async (req, res) => {
    const dbPromise = db.promise();
    try {
        const name = await lookupNameByEmail(dbPromise, req.params.email);
        res.status(200).json({ name });
    } catch (error) {
        console.error('Lookup Name Error:', error);
        res.status(500).json({ error: 'Internal server error while looking up name.' });
    }
});

app.get('/api/profile/by-email/:email', authenticateToken, async (req, res) => {
    const myEmail = req.user.email;
    const otherEmail = req.params.email;
    const dbPromise = db.promise();

    try {
        const [hist] = await dbPromise.query(
            `SELECT 1 FROM messages 
             WHERE (sender_email = ? AND receiver_email = ?) OR (sender_email = ? AND receiver_email = ?) LIMIT 1`,
            [myEmail, otherEmail, otherEmail, myEmail]
        );
        const hasHistory = hist.length > 0;
        const forbidden = () => res.status(403).json({ error: 'You can only view profiles of people you have messaged.' });

        const [alumni] = await dbPromise.query(
            `SELECT full_name, email, department, batch_year, native_place, current_company, past_company,
                    job_title, job_field, experience_years, expertise, location, linkedin_url,
                    profile_picture_url, phone_number, is_active, registration_status
             FROM alumni_users WHERE email = ?`,
            [otherEmail]
        );
        if (alumni.length > 0) {
            const { is_active, registration_status, ...profile } = alumni[0];
            const isPublic = is_active && registration_status === 'Completed';
            if (!isPublic && !hasHistory) return forbidden();
            return res.status(200).json({ data: { role: 'Alumni', ...profile } });
        }

        if (!hasHistory) return forbidden();

        const [students] = await dbPromise.query(
            `SELECT full_name, email, department, graduation_year, headline, skills FROM student_users WHERE email = ?`,
            [otherEmail]
        );
        if (students.length > 0) return res.status(200).json({ data: { role: 'Student', ...students[0] } });

        const [faculty] = await dbPromise.query(
            `SELECT full_name, email, department, qualifications FROM faculty_users WHERE email = ?`,
            [otherEmail]
        );
        if (faculty.length > 0) return res.status(200).json({ data: { role: 'Faculty', ...faculty[0] } });

        const [admins] = await dbPromise.query(
            `SELECT full_name, admin_username, email, role, department FROM admin_users WHERE email = ?`,
            [otherEmail]
        );
        if (admins.length > 0) {
            const a = admins[0];
            return res.status(200).json({ data: { role: a.role, full_name: a.full_name || a.admin_username, email: a.email, department: a.department } });
        }

        return res.status(404).json({ error: 'Profile not found.' });
    } catch (error) {
        console.error('Profile By Email Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching profile.' });
    }
});

app.get('/api/messages/inbox', authenticateToken, async (req, res) => {
    const myEmail = req.user.email;
    const dbPromise = db.promise();

    try {
        const query = `
            SELECT 
                other_email,
                (SELECT message_text FROM messages 
                 WHERE (sender_email = t.other_email AND receiver_email = ?) 
                    OR (sender_email = ? AND receiver_email = t.other_email)
                 ORDER BY created_at DESC LIMIT 1) AS last_message,
                (SELECT created_at FROM messages 
                 WHERE (sender_email = t.other_email AND receiver_email = ?) 
                    OR (sender_email = ? AND receiver_email = t.other_email)
                 ORDER BY created_at DESC LIMIT 1) AS last_message_at,
                (SELECT COUNT(*) FROM messages 
                 WHERE sender_email = t.other_email AND receiver_email = ? AND is_read = FALSE) AS unread_count
            FROM (
                SELECT receiver_email AS other_email FROM messages WHERE sender_email = ?
                UNION
                SELECT sender_email AS other_email FROM messages WHERE receiver_email = ?
            ) t
            ORDER BY last_message_at DESC
        `;
        const params = [myEmail, myEmail, myEmail, myEmail, myEmail, myEmail, myEmail];
        const [rows] = await dbPromise.query(query, params);

        const enrichedRows = await Promise.all(
            rows.map(async (row) => ({
                ...row,
                name: await lookupNameByEmail(dbPromise, row.other_email)
            }))
        );

        res.status(200).json({ data: enrichedRows });
    } catch (error) {
        console.error('Fetch Inbox Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching inbox.' });
    }
});

app.get('/api/messages/conversation', authenticateToken, async (req, res) => {
    const { with: otherEmail } = req.query;
    const myEmail = req.user.email;
    const dbPromise = db.promise();

    try {
        if (!otherEmail) {
            return res.status(400).json({ error: 'The other participant\'s email is required.' });
        }

        const query = `
            SELECT message_id, sender_email, receiver_email, message_text, is_read, created_at 
            FROM messages 
            WHERE (sender_email = ? AND receiver_email = ?) 
               OR (sender_email = ? AND receiver_email = ?)
            ORDER BY created_at ASC
        `;

        const [chatHistory] = await dbPromise.query(query, [myEmail, otherEmail, otherEmail, myEmail]);

        const updateReadStatus = `
            UPDATE messages SET is_read = TRUE 
            WHERE sender_email = ? AND receiver_email = ? AND is_read = FALSE
        `;
        await dbPromise.query(updateReadStatus, [otherEmail, myEmail]);

        res.status(200).json({
            message: 'Conversation fetched successfully.',
            data: chatHistory
        });

    } catch (error) {
        console.error('Fetch Conversation Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching conversation.' });
    }
});

// ==========================================
//        EVENTS HUB & TARGETED ALERTS
// ==========================================

const OFFICIAL_EVENT_TYPES = ['General', 'Webinar', 'Reunion', 'Workshop', 'Networking', 'Placement Drive'];
const ALUMNI_POST_TYPES = ['Job', 'Internship'];

async function getUserTargetingProfile(dbPromise, reqUser) {
    const profile = {
        role: reqUser.role,
        email: reqUser.email || '',
        department: reqUser.department || null,
        year: null,
        location: null,
        job_field: null,
    };

    if (reqUser.role === 'Alumni') {
        const [rows] = await dbPromise.query(
            `SELECT department, batch_year, location, job_field FROM alumni_users WHERE alumni_id = ?`,
            [reqUser.id]
        );
        if (rows[0]) {
            profile.department = rows[0].department || profile.department;
            profile.year = rows[0].batch_year ? Number(rows[0].batch_year) : null;
            profile.location = rows[0].location || null;
            profile.job_field = rows[0].job_field || null;
        }
    } else if (reqUser.role === 'Student') {
        const [rows] = await dbPromise.query(
            `SELECT department, graduation_year FROM student_users WHERE student_id = ?`,
            [reqUser.id]
        );
        if (rows[0]) {
            profile.department = rows[0].department || profile.department;
            profile.year = rows[0].graduation_year ? Number(rows[0].graduation_year) : null;
        }
    } else if (reqUser.role === 'Faculty') {
        const [rows] = await dbPromise.query(
            `SELECT department FROM faculty_users WHERE faculty_id = ?`,
            [reqUser.id]
        );
        if (rows[0]) {
            profile.department = rows[0].department || profile.department;
        }
    }

    return profile;
}

function eventMatchesUser(ev, profile) {
    if (profile.role !== 'Main Admin' && profile.role !== 'Department Admin') {
        if (ev.target_role && ev.target_role !== 'All' && ev.target_role !== profile.role) {
            return false;
        }
    }

    if (ev.target_department) {
        if (!profile.department || normalizeDepartment(ev.target_department) !== normalizeDepartment(profile.department)) {
            return false;
        }
    }

    if (ev.target_year !== null && ev.target_year !== undefined) {
        if (!profile.year || Number(ev.target_year) !== Number(profile.year)) {
            return false;
        }
    }

    if (ev.target_location) {
        if (!profile.location || !String(profile.location).toLowerCase().includes(String(ev.target_location).trim().toLowerCase())) {
            return false;
        }
    }

    if (ev.target_job_field) {
        if (!profile.job_field || !String(profile.job_field).toLowerCase().includes(String(ev.target_job_field).trim().toLowerCase())) {
            return false;
        }
    }

    return true;
}

// 13. Create a New Event / Job posting with optional audience targeting
app.post('/api/events', authenticateToken, async (req, res) => {
    const isAdmin = req.user.role === 'Main Admin' || req.user.role === 'Department Admin';
    const isAlumni = req.user.role === 'Alumni';
    if (!isAdmin && !isAlumni) {
        return res.status(403).json({ error: 'Access Denied: Only Admins and Alumni can post here.' });
    }

    const {
        title,
        description,
        event_date,
        location,
        event_type,
        apply_link,
        target_role,
        target_department,
        target_year,
        target_location,
        target_job_field,
    } = req.body;

    const dbPromise = db.promise();

    try {
        if (!title || !event_date || !location || !event_type) {
            return res.status(400).json({ error: 'Title, date, location, and type are required.' });
        }

        if (isAlumni && !ALUMNI_POST_TYPES.includes(event_type)) {
            return res.status(400).json({ error: 'Alumni can only post Job or Internship openings.' });
        }
        if (isAdmin && !OFFICIAL_EVENT_TYPES.includes(event_type)) {
            return res.status(400).json({ error: 'Invalid event type.' });
        }

        let cleanLink = null;
        if (apply_link && apply_link.trim()) {
            cleanLink = apply_link.trim();
            if (!/^https?:\/\//i.test(cleanLink)) {
                return res.status(400).json({ error: 'Apply link must start with http:// or https://' });
            }
        }

        const allowedTargetRoles = ['All', 'Student', 'Alumni', 'Faculty'];
        const cleanTargetRole = allowedTargetRoles.includes(target_role) ? target_role : 'All';
        const cleanDept = target_department && String(target_department).trim() ? normalizeDepartment(target_department) : null;
        const cleanYear = target_year !== undefined && target_year !== null && String(target_year).trim() !== ''
            ? Number(target_year)
            : null;
        const cleanLocation = target_location && String(target_location).trim() ? String(target_location).trim() : null;
        const cleanJobField = target_job_field && String(target_job_field).trim() ? String(target_job_field).trim() : null;

        const postedByRole = isAdmin ? 'Admin' : 'Alumni';
        const adminId = isAdmin ? req.user.id : null;
        const alumniId = isAlumni ? req.user.id : null;

        const insertQuery = `
            INSERT INTO events (
                title, description, event_date, location, event_type, apply_link,
                posted_by_role, posted_by_admin_id, posted_by_alumni_id,
                target_role, target_department, target_year, target_location, target_job_field
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        await dbPromise.query(insertQuery, [
            title,
            description || null,
            event_date,
            location,
            event_type,
            cleanLink,
            postedByRole,
            adminId,
            alumniId,
            cleanTargetRole,
            cleanDept,
            Number.isNaN(cleanYear) ? null : cleanYear,
            cleanLocation,
            cleanJobField,
        ]);

        res.status(201).json({
            message: isAlumni
                ? 'Opening posted! Matching users will see a notification on their Home page.'
                : 'Event posted! Matching users will see a notification on their Home page.'
        });

    } catch (error) {
        console.error('Create Event Error:', error);
        res.status(500).json({ error: 'Internal server error while creating event.' });
    }
});

// 14. Fetch all upcoming events & openings (any logged-in user)
app.get('/api/events', authenticateToken, async (req, res) => {
    const dbPromise = db.promise();

    try {
        const query = `
            SELECT 
                e.event_id, e.title, e.description,
                DATE_FORMAT(e.event_date, '%Y-%m-%d') AS event_date,
                e.location, e.event_type, e.apply_link, e.posted_by_role,
                e.posted_by_admin_id, e.posted_by_alumni_id,
                e.target_role, e.target_department, e.target_year, e.target_location, e.target_job_field,
                COALESCE(al.full_name, ad.full_name, ad.admin_username, 'Former member') AS posted_by_name,
                COALESCE(al.email, ad.email) AS poster_email,
                al.current_company AS poster_company,
                al.job_title AS poster_job_title
            FROM events e
            LEFT JOIN alumni_users al ON e.posted_by_alumni_id = al.alumni_id
            LEFT JOIN admin_users ad ON e.posted_by_admin_id = ad.admin_id
            WHERE DATE(e.event_date) >= CURDATE()
            ORDER BY e.event_date ASC
        `;
        const [rows] = await dbPromise.query(query);

        const isAdminViewer = req.user.role === 'Main Admin' || req.user.role === 'Department Admin';
        const data = rows.map(({ posted_by_admin_id, posted_by_alumni_id, ...row }) => {
            const isOwner =
                (row.posted_by_role === 'Admin' && isAdminViewer && posted_by_admin_id === req.user.id) ||
                (row.posted_by_role === 'Alumni' && req.user.role === 'Alumni' && posted_by_alumni_id === req.user.id);
            return { ...row, can_delete: req.user.role === 'Main Admin' || isOwner };
        });

        res.status(200).json({ message: 'Events fetched successfully.', count: data.length, data });

    } catch (error) {
        console.error('Fetch Events Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching events.' });
    }
});

// 14b. Fetch targeted pop-up notifications for the logged-in user's Home page
app.get('/api/events/home-notifications', authenticateToken, async (req, res) => {
    const dbPromise = db.promise();
    try {
        const profile = await getUserTargetingProfile(dbPromise, req.user);

        const [rows] = await dbPromise.query(`
            SELECT
                e.event_id, e.title, e.description,
                DATE_FORMAT(e.event_date, '%Y-%m-%d') AS event_date,
                e.location, e.event_type, e.apply_link, e.posted_by_role,
                e.target_role, e.target_department, e.target_year, e.target_location, e.target_job_field,
                COALESCE(al.full_name, ad.full_name, ad.admin_username, 'RIT Team') AS posted_by_name
            FROM events e
            LEFT JOIN alumni_users al ON e.posted_by_alumni_id = al.alumni_id
            LEFT JOIN admin_users ad ON e.posted_by_admin_id = ad.admin_id
            WHERE DATE(e.event_date) >= CURDATE()
              AND e.event_id NOT IN (
                  SELECT event_id FROM dismissed_event_alerts WHERE user_email = ?
              )
            ORDER BY e.created_at DESC, e.event_date ASC
        `, [req.user.email || '']);

        const matched = rows.filter((ev) => eventMatchesUser(ev, profile));
        res.status(200).json({ count: matched.length, data: matched });
    } catch (error) {
        console.error('Home Notifications Error:', error);
        res.status(500).json({ error: 'Failed to fetch targeted notifications.' });
    }
});

// 14c. Dismiss a pop-up event notification on Home
app.post('/api/events/:event_id/dismiss-alert', authenticateToken, async (req, res) => {
    const dbPromise = db.promise();
    try {
        await dbPromise.query(
            `INSERT IGNORE INTO dismissed_event_alerts (event_id, user_email) VALUES (?, ?)`,
            [req.params.event_id, req.user.email || '']
        );
        res.status(200).json({ message: 'Notification dismissed.' });
    } catch (error) {
        console.error('Dismiss Alert Error:', error);
        res.status(500).json({ error: 'Failed to dismiss notification.' });
    }
});

// 15. Delete an event / opening
app.delete('/api/events/:event_id', authenticateToken, async (req, res) => {
    const dbPromise = db.promise();
    try {
        const [rows] = await dbPromise.query(
            'SELECT event_id, posted_by_role, posted_by_admin_id, posted_by_alumni_id FROM events WHERE event_id = ?',
            [req.params.event_id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Event not found.' });
        }
        const ev = rows[0];
        const isAdminUser = req.user.role === 'Main Admin' || req.user.role === 'Department Admin';
        const isOwner =
            (ev.posted_by_role === 'Admin' && isAdminUser && ev.posted_by_admin_id === req.user.id) ||
            (ev.posted_by_role === 'Alumni' && req.user.role === 'Alumni' && ev.posted_by_alumni_id === req.user.id);

        if (req.user.role !== 'Main Admin' && !isOwner) {
            return res.status(403).json({ error: 'You can only delete posts you created.' });
        }

        await dbPromise.query('DELETE FROM events WHERE event_id = ?', [req.params.event_id]);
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
    const dbPromise = db.promise();

    try {
        let query = `
            SELECT alumni_id, full_name, department, batch_year, current_company, 
                   job_title, job_field, experience_years, expertise, location, 
                   linkedin_url, profile_picture_url 
            FROM alumni_users 
            WHERE is_active = TRUE AND registration_status = 'Completed'
        `;

        const queryParams = [];

        if (search) {
            query += ` AND full_name LIKE ?`;
            queryParams.push(`%${search}%`);
        }
        if (department) {
            query += ` AND department = ?`;
            queryParams.push(department);
        }
        if (batch_year) {
            query += ` AND batch_year = ?`;
            queryParams.push(batch_year);
        }
        if (job_field) {
            query += ` AND job_field = ?`;
            queryParams.push(job_field);
        }
        if (location) {
            query += ` AND location LIKE ?`;
            queryParams.push(`%${location}%`);
        }
        if (company_name) {
            query += ` AND current_company LIKE ?`;
            queryParams.push(`%${company_name}%`);
        }

        query += ` ORDER BY batch_year DESC`;

        const [alumni] = await dbPromise.query(query, queryParams);

        res.status(200).json({
            message: 'Alumni directory fetched successfully.',
            count: alumni.length,
            data: alumni
        });

    } catch (error) {
        console.error('Directory Search Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching directory.' });
    }
});

app.get('/api/alumni/profile/:id', async (req, res) => {
    const alumniId = req.params.id;
    const dbPromise = db.promise();

    try {
        const query = `
            SELECT 
                alumni_id, full_name, email, batch_year, department, 
                native_place, current_company, past_company, job_title, 
                job_field, experience_years, expertise, location, 
                linkedin_url, profile_picture_url, phone_number
            FROM alumni_users 
            WHERE alumni_id = ?
        `;

        const [alumni] = await dbPromise.query(query, [alumniId]);

        if (alumni.length === 0) {
            return res.status(404).json({ error: 'Alumni profile not found.' });
        }

        res.status(200).json({
            message: 'Profile fetched successfully.',
            data: alumni[0]
        });

    } catch (error) {
        console.error('Fetch Profile Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching profile.' });
    }
});

app.get('/api/admin/sample-student-file', authenticateToken, (req, res) => {
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const sampleData = [
        { 'Full Name': 'Pruthvi Patil', 'PRN': 2410022, 'Department': 'CSIT', 'Graduation Year': 2028, 'Phone No.': 9922443355, 'College email': '2410022@ritindia.edu' }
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
    if (req.user.role !== 'Main Admin' && req.user.role !== 'Department Admin') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const sampleData = [
        { 'Full Name': 'Amol Adamuthe', 'PRN': 101, 'Department': 'Computer Science & Information Technology', 'Email Id': 'amol.adamuthe@example.com', 'Phone No.': 9922443355, 'Qualifications': 'PhD' }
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
    if (req.user.role !== 'Student' && req.user.role !== 'Faculty') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: 'Current and new password are both required.' });
    }

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
        return res.status(400).json({
            error: 'New password must be at least 8 characters long, with 1 uppercase letter, 1 number, and 1 special character.'
        });
    }

    const table = req.user.role === 'Student' ? 'student_users' : 'faculty_users';
    const idColumn = req.user.role === 'Student' ? 'student_id' : 'faculty_id';
    const dbPromise = db.promise();

    try {
        const [rows] = await dbPromise.query(
            `SELECT password_hash FROM ${table} WHERE ${idColumn} = ?`,
            [req.user.id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const isMatch = await bcrypt.compare(currentPassword, rows[0].password_hash);
        if (!isMatch) {
            return res.status(401).json({ error: 'Current password is incorrect.' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);
        await dbPromise.query(
            `UPDATE ${table} SET password_hash = ? WHERE ${idColumn} = ?`,
            [hashedPassword, req.user.id]
        );

        res.status(200).json({ message: 'Password updated successfully.' });
    } catch (error) {
        console.error('User Password Change Error:', error);
        res.status(500).json({ error: 'Internal server error while updating password.' });
    }
});

app.get('/api/student/profile', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Student') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const dbPromise = db.promise();
    try {
        const [rows] = await dbPromise.query(
            `SELECT student_id, prn, full_name, headline, skills, email, department, graduation_year, phone_number, created_at 
             FROM student_users WHERE student_id = ?`,
            [req.user.id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Student not found.' });
        }
        res.status(200).json({ data: rows[0] });
    } catch (error) {
        console.error('Error fetching student profile:', error);
        res.status(500).json({ error: 'Failed to fetch profile.' });
    }
});

app.put('/api/student/update-profile', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Student') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const { headline, skills, phone_number } = req.body;
    const dbPromise = db.promise();
    try {
        await dbPromise.query(
            `UPDATE student_users SET headline = ?, skills = ?, phone_number = ? WHERE student_id = ?`,
            [headline || null, skills || null, phone_number, req.user.id]
        );
        res.status(200).json({ message: 'Profile updated successfully.' });
    } catch (error) {
        console.error('Error updating student profile:', error);
        res.status(500).json({ error: 'Failed to update profile.' });
    }
});

app.get('/api/faculty/profile', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Faculty') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const dbPromise = db.promise();
    try {
        const [rows] = await dbPromise.query(
            `SELECT faculty_id, prn, full_name, email, department, qualifications, phone_number, created_at 
             FROM faculty_users WHERE faculty_id = ?`,
            [req.user.id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Faculty member not found.' });
        }
        res.status(200).json({ data: rows[0] });
    } catch (error) {
        console.error('Error fetching faculty profile:', error);
        res.status(500).json({ error: 'Failed to fetch profile.' });
    }
});

app.put('/api/faculty/update-profile', authenticateToken, async (req, res) => {
    if (req.user.role !== 'Faculty') {
        return res.status(403).json({ error: 'Access Denied.' });
    }
    const { qualifications, phone_number } = req.body;
    const dbPromise = db.promise();
    try {
        await dbPromise.query(
            `UPDATE faculty_users SET qualifications = ?, phone_number = ? WHERE faculty_id = ?`,
            [qualifications || null, phone_number, req.user.id]
        );
        res.status(200).json({ message: 'Profile updated successfully.' });
    } catch (error) {
        console.error('Error updating faculty profile:', error);
        res.status(500).json({ error: 'Failed to update profile.' });
    }
});

// ==========================================
//        HOMEPAGE STATISTICS ROUTE
// ==========================================
app.get('/api/stats', async (req, res) => {
    const dbPromise = db.promise();
    try {
        const [[alumniRow]] = await dbPromise.query(
            `SELECT COUNT(*) AS count
             FROM alumni_users
             WHERE is_active = TRUE
               AND (registration_status = 'Completed' OR registration_status IS NULL)`
        );

        const [[studentRow]] = await dbPromise.query(
            `SELECT COUNT(*) AS count
             FROM student_users
             WHERE is_active = TRUE`
        );

        const [[eventRow]] = await dbPromise.query(
            `SELECT COUNT(*) AS count
             FROM events`
        );

        const [[deptRow]] = await dbPromise.query(
            `SELECT COUNT(DISTINCT department) AS count
             FROM (
                 SELECT department FROM alumni_users WHERE department IS NOT NULL AND TRIM(department) <> ''
                 UNION
                 SELECT department FROM student_users WHERE department IS NOT NULL AND TRIM(department) <> ''
                 UNION
                 SELECT department FROM faculty_users WHERE department IS NOT NULL AND TRIM(department) <> ''
                 UNION
                 SELECT department FROM admin_users WHERE department IS NOT NULL AND TRIM(department) <> ''
             ) all_depts`
        );

        const deptCount = Number(deptRow?.count ?? 0);

        res.status(200).json({
            verifiedAlumni: Number(alumniRow?.count ?? 0),
            students: Number(studentRow?.count ?? 0),
            events: Number(eventRow?.count ?? 0),
            departments: deptCount > 0 ? deptCount : 9,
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
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});