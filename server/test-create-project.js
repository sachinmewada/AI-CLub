const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const db = new sqlite3.Database(path.join(__dirname, 'database.sqlite'));

db.all(`SELECT * FROM projects`, [], (err, rows) => {
    if (err) {
        console.error(err);
    } else {
        console.log("Current projects:");
        console.table(rows);
    }

    // Check Teams as well
    db.all(`SELECT * FROM teams`, [], (err, teams) => {
        console.log("\nCurrent Teams:");
        console.table(teams);
        db.close();
    });
});
