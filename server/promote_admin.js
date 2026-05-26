const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

const email = process.argv[2];

if (!email) {
    console.error('Usage: node promote_admin.js <email>');
    process.exit(1);
}

db.run(`UPDATE users SET role = 'Admin' WHERE email = ?`, [email.toLowerCase()], function (err) {
    if (err) {
        console.error('Error updating user:', err.message);
    } else if (this.changes === 0) {
        console.log('User not found.');
    } else {
        console.log(`User ${email} promoted to Admin successfully.`);
    }
    db.close();
});
