const bcrypt = require('bcrypt');
const mysql = require('mysql2');
require('dotenv').config();

// Connect to your database
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

// Hash the new password 'admin123' and update the database
bcrypt.hash('admin123', 10, (err, hash) => {
    if (err) throw err;
    
    const query = "UPDATE admin_users SET password_hash = ? WHERE admin_username = 'main_admin'";
    db.query(query, [hash], (err, result) => {
        if (err) throw err;
        console.log("✅ Success! The password for 'main_admin' is now: admin123");
        process.exit();
    });
});