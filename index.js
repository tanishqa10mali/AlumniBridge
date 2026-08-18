const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const multer = require('multer'); // Add this
const csv = require('csv-parser'); // Add this
const fs = require('fs'); // Add this (built into Node.js)
require('dotenv').config();

const app = express();
const upload = multer({ dest: 'uploads/' });
// Middleware
app.use(cors());
app.use(express.json());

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
    const { full_name, email, batch_year, department } = req.body;

    const query = `
        INSERT INTO pending_alumni_requests 
        (full_name, email, batch_year, department) 
        VALUES (?, ?, ?, ?)
    `;
    
    db.query(query, [full_name, email, batch_year, department], (err, result) => {
        if (err) {
            console.error('Error saving request:', err);
            if(err.code === 'ER_DUP_ENTRY') {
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

// 2. Admin Approves Alumni Request
app.post('/api/admin/approve-alumni/:request_id', async (req, res) => {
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
        if(error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'An official alumni account with this email or username already exists.' });
        }
        res.status(500).json({ error: 'Internal server error during approval.' });
    }
});
// ==========================================
//        ADMIN USER MANAGEMENT ROUTES
// ==========================================

// 3. Admin: Add Single Student
app.post('/api/admin/add-student', async (req, res) => {
    const { prn, full_name, phone_number, department, email, graduation_year } = req.body;
    const dbPromise = db.promise();

    try {
        const firstName = full_name.split(' ')[0].toLowerCase();
        const defaultPassword = `${firstName}${graduation_year}`;
        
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
        if(error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'A student with this PRN or Email already exists.' });
        }
        res.status(500).json({ error: 'Internal server error while adding student.' });
    }
});

// 4. Admin: Add Single Faculty
app.post('/api/admin/add-faculty', async (req, res) => {
    const { prn, full_name, phone_number, department, email, qualifications } = req.body;
    const dbPromise = db.promise();

    try {
        const defaultPassword = `faculty${department.substring(0,3).toLowerCase()}`;
        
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
        if(error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'A faculty member with this PRN or Email already exists.' });
        }
        res.status(500).json({ error: 'Internal server error while adding faculty.' });
    }
});

// 5. Admin: Bulk Upload Students from CSV
app.post('/api/admin/bulk-upload-students', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded.' });
    }

    const results = [];
    const dbPromise = db.promise();

    fs.createReadStream(req.file.path)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', async () => {
            try {
                const insertData = [];

                for (const row of results) {
                    const firstName = row.full_name.split(' ')[0].toLowerCase();
                    const defaultPassword = `${firstName}${row.graduation_year}`;
                    
                    const salt = await bcrypt.genSalt(10);
                    const hashedPassword = await bcrypt.hash(defaultPassword, salt);

                    insertData.push([
                        row.prn,
                        row.full_name,
                        row.phone_number,
                        row.department,
                        row.email,
                        row.graduation_year,
                        hashedPassword
                    ]);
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
                if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
                if (error.code === 'ER_DUP_ENTRY') {
                    return res.status(400).json({ error: 'Upload failed: A PRN or Email in the file already exists.' });
                }
                res.status(500).json({ error: 'Internal server error during bulk upload.' });
            }
        });
});

// 6. Admin: Bulk Upload Faculty from CSV
app.post('/api/admin/bulk-upload-faculty', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded.' });
    }

    const results = [];
    const dbPromise = db.promise();

    fs.createReadStream(req.file.path)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', async () => {
            try {
                const insertData = [];

                for (const row of results) {
                    const defaultPassword = `faculty${row.department.substring(0,3).toLowerCase()}`;
                    
                    const salt = await bcrypt.genSalt(10);
                    const hashedPassword = await bcrypt.hash(defaultPassword, salt);

                    insertData.push([
                        row.prn,
                        row.full_name,
                        row.phone_number,
                        row.department,
                        row.email,
                        row.qualifications,
                        hashedPassword
                    ]);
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
                if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
                if (error.code === 'ER_DUP_ENTRY') {
                    return res.status(400).json({ error: 'Upload failed: A PRN or Email in the file already exists.' });
                }
                res.status(500).json({ error: 'Internal server error during bulk upload.' });
            }
        });
});

// 7. Admin: Remove a Student
app.delete('/api/admin/remove-student/:email', async (req, res) => {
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
app.delete('/api/admin/remove-faculty/:email', async (req, res) => {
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
//        UNIVERSAL LOGIN ROUTE
// ==========================================

// 3. Login for All Users (Alumni, Student, Faculty, Admin)
app.post('/api/auth/login', async (req, res) => {
    // We expect username (or PRN), password, and role from the frontend
    const { username, password, role } = req.body;
    const dbPromise = db.promise();

    try {
        // --- 1. ALUMNI LOGIN ---
        if (role === 'Alumni') {
            const [users] = await dbPromise.query('SELECT * FROM alumni_users WHERE username = ?', [username]);
            if (users.length === 0) return res.status(401).json({ error: 'Invalid username or password.' });
            
            const user = users[0];
            const isMatch = await bcrypt.compare(password, user.password_hash);
            if (!isMatch) return res.status(401).json({ error: 'Invalid username or password.' });

            const token = jwt.sign({ id: user.alumni_id, role: 'Alumni' }, process.env.JWT_SECRET, { expiresIn: '24h' });

            if (user.is_first_login) {
                return res.status(200).json({
                    message: 'First login detected. Mandatory password change required.',
                    token, isFirstLogin: true, user: { id: user.alumni_id, username: user.username, name: user.full_name }
                });
            }
            return res.status(200).json({
                message: 'Login successful!',
                token, isFirstLogin: false, user: { id: user.alumni_id, username: user.username, name: user.full_name }
            });
        }

        // --- 2. STUDENT LOGIN ---
        else if (role === 'Student') {
            const [users] = await dbPromise.query('SELECT * FROM student_users WHERE prn = ?', [username]);
            if (users.length === 0) return res.status(401).json({ error: 'Invalid PRN or password.' });

            const user = users[0];
            const isMatch = await bcrypt.compare(password, user.password_hash);
            if (!isMatch) return res.status(401).json({ error: 'Invalid PRN or password.' });

            const token = jwt.sign({ id: user.student_id, role: 'Student' }, process.env.JWT_SECRET, { expiresIn: '24h' });
            return res.status(200).json({
                message: 'Login successful!',
                token, user: { id: user.student_id, prn: user.prn, name: user.full_name, department: user.department }
            });
        }

        // --- 3. FACULTY LOGIN ---
        else if (role === 'Faculty') {
            const [users] = await dbPromise.query('SELECT * FROM faculty_users WHERE prn = ?', [username]);
            if (users.length === 0) return res.status(401).json({ error: 'Invalid PRN or password.' });

            const user = users[0];
            const isMatch = await bcrypt.compare(password, user.password_hash);
            if (!isMatch) return res.status(401).json({ error: 'Invalid PRN or password.' });

            const token = jwt.sign({ id: user.faculty_id, role: 'Faculty' }, process.env.JWT_SECRET, { expiresIn: '24h' });
            return res.status(200).json({
                message: 'Login successful!',
                token, user: { id: user.faculty_id, prn: user.prn, name: user.full_name, department: user.department }
            });
        }

        // --- 4. ADMIN LOGIN (SUPER & DEPT) ---
        else if (role === 'Admin') {
            // A. Check if it's the SUPERADMIN
            if (username === 'SUPERADMIN') {
                const [admins] = await dbPromise.query('SELECT * FROM admin_users WHERE admin_username = ?', [username]);
                if (admins.length === 0) return res.status(401).json({ error: 'Super Admin not found.' });
                
                const adminUser = admins[0];
                const isMatch = await bcrypt.compare(password, adminUser.password_hash);
                if (!isMatch) return res.status(401).json({ error: 'Invalid Admin credentials.' });

                const token = jwt.sign({ id: adminUser.admin_id, role: adminUser.role }, process.env.JWT_SECRET, { expiresIn: '24h' });
                return res.status(200).json({
                    message: 'Super Admin Login successful!',
                    token, user: { username: adminUser.admin_username, role: adminUser.role }
                });
            } 
            
            // B. If not SUPERADMIN, it must be a Dept Admin (Faculty)
            else {
                // First, authenticate as Faculty
                const [faculties] = await dbPromise.query('SELECT * FROM faculty_users WHERE prn = ?', [username]);
                if (faculties.length === 0) return res.status(401).json({ error: 'Invalid PRN or password.' });

                const facultyUser = faculties[0];
                const isMatch = await bcrypt.compare(password, facultyUser.password_hash);
                if (!isMatch) return res.status(401).json({ error: 'Invalid PRN or password.' });

                // Password is correct. Now check if they have Admin rights in the admin_users table!
                const [adminRights] = await dbPromise.query('SELECT * FROM admin_users WHERE admin_username = ?', [username]);
                if (adminRights.length === 0) {
                    return res.status(403).json({ error: 'Access Denied: You are a Faculty member, but you do not have Admin privileges.' });
                }

                const adminUser = adminRights[0];
                const token = jwt.sign({ 
                    id: facultyUser.faculty_id, 
                    role: adminUser.role, // 'Dept_Admin'
                    department: adminUser.department 
                }, process.env.JWT_SECRET, { expiresIn: '24h' });

                return res.status(200).json({
                    message: 'Department Admin Login successful!',
                    token, user: { prn: facultyUser.prn, name: facultyUser.full_name, role: adminUser.role, department: adminUser.department }
                });
            }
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

// 4. Force Password Change (Alumni)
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

// 5. Mandatory Profile Update (First-Time Login Flow)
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
        if(error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'That phone number or LinkedIn URL is already in use.' });
        }
        res.status(500).json({ error: 'Internal server error while updating profile.' });
    }
});
// ==========================================
//        CHAT & MESSAGING ROUTES
// ==========================================

// 11. Send a New Message
app.post('/api/messages/send', async (req, res) => {
    const { sender_email, receiver_email, message_text } = req.body;
    const dbPromise = db.promise();

    try {
        if (!sender_email || !receiver_email || !message_text) {
            return res.status(400).json({ error: 'Sender, receiver, and message text are required.' });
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

// 12. Fetch Chat History (Conversation between two users)
app.get('/api/messages/conversation', async (req, res) => {
    // We pass the two emails in the URL query, e.g., ?user1=student@rit.edu&user2=alumni@google.com
    const { user1, user2 } = req.query;
    const dbPromise = db.promise();

    try {
        if (!user1 || !user2) {
            return res.status(400).json({ error: 'Both user emails are required to fetch a conversation.' });
        }

        // Fetch all messages where these two users are the sender/receiver, ordered from oldest to newest
        const query = `
            SELECT message_id, sender_email, receiver_email, message_text, is_read, created_at 
            FROM messages 
            WHERE (sender_email = ? AND receiver_email = ?) 
               OR (sender_email = ? AND receiver_email = ?)
            ORDER BY created_at ASC
        `;
        
        const [chatHistory] = await dbPromise.query(query, [user1, user2, user2, user1]);

        // Optional: If user1 is fetching the chat, mark all messages sent by user2 as "read"
        const updateReadStatus = `
            UPDATE messages SET is_read = TRUE 
            WHERE sender_email = ? AND receiver_email = ? AND is_read = FALSE
        `;
        await dbPromise.query(updateReadStatus, [user2, user1]);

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
//        EVENTS HUB ROUTES
// ==========================================

// 13. Create a New Event (Admins & Alumni Only)
app.post('/api/events/create', async (req, res) => {
    // We now expect the frontend to pass the user's ID and Role
    const { title, description, event_date, location, event_type, role, userId } = req.body;
    const dbPromise = db.promise();

    try {
        if (role !== 'Admin' && role !== 'Alumni') {
            return res.status(403).json({ error: 'Access Denied: Only Admins and Alumni can create events.' });
        }

        if (!title || !event_date || !location || !userId) {
            return res.status(400).json({ error: 'Title, date, location, and user ID are required.' });
        }

        // Determine which foreign key to fill based on the user's role
        let adminId = role === 'Admin' ? userId : null;
        let alumniId = role === 'Alumni' ? userId : null;

        const insertQuery = `
            INSERT INTO events (title, description, event_date, location, event_type, posted_by_role, posted_by_admin_id, posted_by_alumni_id) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        await dbPromise.query(insertQuery, [title, description, event_date, location, event_type, role, adminId, alumniId]);

        res.status(201).json({ message: 'Event created successfully!' });

    } catch (error) {
        console.error('Create Event Error:', error);
        res.status(500).json({ error: 'Internal server error while creating event.' });
    }
});

// 14. Fetch All Upcoming Events (Viewable by Everyone)
app.get('/api/events', async (req, res) => {
    const dbPromise = db.promise();

    try {
        // We can use JOINs to get the actual name of the person who posted it!
        const query = `
            SELECT 
                e.event_id, e.title, e.description, e.event_date, e.location, e.event_type, e.posted_by_role,
                COALESCE(al.full_name, ad.admin_username) AS posted_by_name
            FROM events e
            LEFT JOIN alumni_users al ON e.posted_by_alumni_id = al.alumni_id
            LEFT JOIN admin_users ad ON e.posted_by_admin_id = ad.admin_id
            WHERE e.event_date >= CURDATE()
            ORDER BY e.event_date ASC
        `;
        
        const [events] = await dbPromise.query(query);

        res.status(200).json({
            message: 'Events fetched successfully.',
            count: events.length,
            data: events
        });

    } catch (error) {
        console.error('Fetch Events Error:', error);
        res.status(500).json({ error: 'Internal server error while fetching events.' });
    }
});
// ==========================================
//        START THE SERVER
// ==========================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
// ==========================================
//        SHARED FEATURES (ALL USERS)
// ==========================================

// 9. Search Alumni Directory (With Filters)
app.get('/api/alumni/directory', async (req, res) => {
    // Read query parameters including the new location and company filters
    const { search, department, batch_year, job_field, location, company_name } = req.query;
    const dbPromise = db.promise();

    try {
        // Start with the base query
        let query = `
            SELECT alumni_id, full_name, department, batch_year, current_company, 
                   job_title, job_field, experience_years, expertise, location, 
                   linkedin_url, profile_picture_url 
            FROM alumni_users 
            WHERE is_active = TRUE AND registration_status = 'Completed'
        `;
        
        const queryParams = [];

        // Dynamically add filters if they are provided
        if (search) {
            query += ` AND full_name LIKE ?`;
            queryParams.push(`%${search}%`); 
        }
        if (department) {
            query += ` AND department = ?`;
            queryParams.push(department); // Exact match for dropdowns
        }
        if (batch_year) {
            query += ` AND batch_year = ?`;
            queryParams.push(batch_year); // Exact match for dropdowns
        }
        if (job_field) {
            query += ` AND job_field = ?`;
            queryParams.push(job_field); // Exact match for dropdowns
        }
        if (location) {
            query += ` AND location LIKE ?`;
            queryParams.push(`%${location}%`); // Partial match for broader location search
        }
        if (company_name) {
            query += ` AND current_company LIKE ?`;
            queryParams.push(`%${company_name}%`); // Partial match for company names
        }

        // Order the results to show the most recent graduates first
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
// 10. Fetch Single Alumni Profile (For Interactive Profile Modal)
app.get('/api/alumni/profile/:id', async (req, res) => {
    const alumniId = req.params.id;
    const dbPromise = db.promise();

    try {
        // Fetching exactly what exists in our database schema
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