const { createDb } = require('./db');
const path = require('path');

const db = createDb();

async function checkRemote() {
    try {
        await db.init();
        console.log("Database initialized (should be remote if .env is set)");

        db.all("SELECT * FROM teams", [], (err, teams) => {
            if (err) {
                console.error("Error fetching teams:", err);
            } else {
                console.log("\nRemote Teams:");
                console.table(teams);

                db.all("SELECT * FROM projects", [], (err, projects) => {
                    if (err) {
                        console.error("Error fetching projects:", err);
                    } else {
                        console.log("\nRemote Projects:");
                        console.table(projects);
                    }
                    process.exit(0);
                });
            }
        });
    } catch (err) {
        console.error("Init error:", err);
        process.exit(1);
    }
}

checkRemote();
