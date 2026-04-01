const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const { sendTokenGeneratedEmail, sendTurnApproachingEmail } = require("./emailService");


const app = express();
app.use(cors());
app.use(bodyParser.json());

// Serve frontend static files
app.use(express.static(path.join(__dirname, "..", "FRONTED")));

// Redirect root to login page
app.get('/', (req, res) => {
  res.redirect('/login.html');
});

// Initialize SQLite database
const db = new sqlite3.Database(path.join(__dirname, "queue.db"), (err) => {
  if (err) {
    console.error("Error opening database", err.message);
  } else {
    console.log("Connected to the SQLite database.");
    
    // Create users table
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL
    )`);

    // Create queue table
    db.run(`CREATE TABLE IF NOT EXISTS queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token INTEGER NOT NULL,
      service_type TEXT NOT NULL DEFAULT 'General',
      user_email TEXT DEFAULT '',
      timestamp TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      status TEXT NOT NULL DEFAULT 'waiting',
      notified INTEGER NOT NULL DEFAULT 0
    )`);

    // Create stats table to hold single row of global stats
    db.run(`CREATE TABLE IF NOT EXISTS stats (
      id INTEGER PRIMARY KEY,
      current_token INTEGER NOT NULL DEFAULT 0,
      total_served INTEGER NOT NULL DEFAULT 0
    )`, () => {
      // Initialize stats if empty
      db.get(`SELECT id FROM stats WHERE id = 1`, [], (err, row) => {
        if (!row) {
          db.run(`INSERT INTO stats (id, current_token, total_served) VALUES (1, 0, 0)`);
        }
      });
    });
  }
});

/* REGISTER */
app.post("/register", (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  const sql = `INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'user')`;
  db.run(sql, [name, email, password], function(err) {
    if (err) {
      if (err.message.includes("UNIQUE constraint failed")) {
        return res.status(409).json({ message: "Email already registered" });
      }
      return res.status(500).json({ message: "Database error" });
    }
    res.json({ message: "Registered successfully" });
  });
});

/* LOGIN */
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (email === "admin@gmail.com" && password === "admin") {
    return res.json({ role: "admin", name: "Admin" });
  }

  const sql = `SELECT * FROM users WHERE email = ? AND password = ?`;
  db.get(sql, [email, password], (err, user) => {
    if (err) return res.status(500).json({ message: "Database error" });
    if (!user) return res.status(401).json({ message: "Invalid credentials" });
    
    res.json({ role: "user", name: user.name });
  });
});

/* GENERATE TOKEN */
app.post("/token", (req, res) => {
  const serviceType = (req.body && req.body.serviceType) || "General";
  const userEmail = (req.body && req.body.email) || "";

  // Get the last token number
  db.get(`SELECT MAX(token) as max_token FROM queue`, [], (err, row) => {
    if (err) return res.status(500).json({ message: "Database error" });
    
    // First token is 1, otherwise increment max
    let nextToken = (row.max_token || 0) + 1;
    
    // Check if the stats total_served is higher (meaning queue was completely served)
    db.get(`SELECT current_token, total_served FROM stats WHERE id = 1`, [], (err, statsRow) => {
      const dbBaseValue = statsRow ? statsRow.total_served : 0;
      
      // We want to ensure tokens never reset back to 1 unless admin resets the queue
      const token = Math.max(nextToken, dbBaseValue + 1);

      const sqlInsert = `INSERT INTO queue (token, service_type, user_email, status) VALUES (?, ?, ?, 'waiting')`;
      db.run(sqlInsert, [token, serviceType, userEmail], function(err) {
        if (err) return res.status(500).json({ message: "Database error" });
        
        // Return position (count of waiting tokens)
        db.get(`SELECT COUNT(*) as queueLength FROM queue WHERE status = 'waiting'`, [], (err, countRow) => {
          const position = countRow.queueLength;

          // Send token generated email notification
          if (userEmail) {
            sendTokenGeneratedEmail(userEmail, token, serviceType, position)
              .then(() => console.log(`Token email sent to ${userEmail}`))
              .catch((e) => console.error(`Failed to send token email:`, e.message));
          }

          res.json({ 
            token, 
            serviceType,
            position, 
            queueLength: position 
          });
        });
      });
    });
  });
});

/* NEXT TOKEN (ADMIN) */
app.get("/next", (req, res) => {
  // Find the oldest waiting token
  db.get(`SELECT token FROM queue WHERE status = 'waiting' ORDER BY id ASC LIMIT 1`, [], (err, row) => {
    if (err) return res.status(500).json({ message: "Database error" });
    
    if (!row) {
      db.get(`SELECT current_token FROM stats WHERE id = 1`, [], (err, statRow) => {
        return res.json({ message: "Queue empty", currentToken: statRow ? statRow.current_token : 0 });
      });
      return;
    }
    
    const servingToken = row.token;

    // Update token status to served
    db.run(`UPDATE queue SET status = 'served' WHERE token = ?`, [servingToken], (err) => {
      if (err) return res.status(500).json({ message: "Database error" });
      
      // Update global stats
      db.run(`UPDATE stats SET current_token = ?, total_served = total_served + 1 WHERE id = 1`, [servingToken], (err) => {
        if (err) return res.status(500).json({ message: "Database error" });
        
        // Get remaining count
        db.get(`SELECT COUNT(*) as remaining FROM queue WHERE status = 'waiting'`, [], (err, countRow) => {
          db.get(`SELECT total_served FROM stats WHERE id = 1`, [], (err, statRow) => {

            // Send "turn approaching" email to the next 2 people in queue
            db.all(`SELECT token, user_email, notified FROM queue WHERE status = 'waiting' ORDER BY id ASC LIMIT 2`, [], (err, upcoming) => {
              if (!err && upcoming) {
                upcoming.forEach((entry, index) => {
                  if (entry.user_email && !entry.notified) {
                    sendTurnApproachingEmail(entry.user_email, entry.token, index + 1)
                      .then(() => {
                        console.log(`Turn approaching email sent to ${entry.user_email} (token #${entry.token})`);
                        db.run(`UPDATE queue SET notified = 1 WHERE token = ?`, [entry.token]);
                      })
                      .catch((e) => console.error(`Failed to send approaching email:`, e.message));
                  }
                });
              }
            });

            res.json({ 
              currentToken: servingToken, 
              remaining: countRow.remaining, 
              totalServed: statRow.total_served 
            });
          });
        });
      });
    });
  });
});



/* SKIP TOKEN (ADMIN) - marks as skipped (no show) */
app.get("/skip", (req, res) => {
  // Find the oldest waiting token
  db.get(`SELECT token FROM queue WHERE status = 'waiting' ORDER BY id ASC LIMIT 1`, [], (err, row) => {
    if (err) return res.status(500).json({ message: "Database error" });
    
    if (!row) {
      db.get(`SELECT current_token FROM stats WHERE id = 1`, [], (err, statRow) => {
        return res.json({ message: "Queue empty", currentToken: statRow ? statRow.current_token : 0 });
      });
      return;
    }
    
    const skippedToken = row.token;

    // Update token status to skipped
    db.run(`UPDATE queue SET status = 'skipped' WHERE token = ?`, [skippedToken], (err) => {
      if (err) return res.status(500).json({ message: "Database error" });
      
      // Update global stats
      db.run(`UPDATE stats SET current_token = ?, total_served = total_served + 1 WHERE id = 1`, [skippedToken], (err) => {
        if (err) return res.status(500).json({ message: "Database error" });
        
        // Get remaining count
        db.get(`SELECT COUNT(*) as remaining FROM queue WHERE status = 'waiting'`, [], (err, countRow) => {
          db.get(`SELECT total_served FROM stats WHERE id = 1`, [], (err, statRow) => {

            // Send "turn approaching" email to the next 2 people in queue
            db.all(`SELECT token, user_email, notified FROM queue WHERE status = 'waiting' ORDER BY id ASC LIMIT 2`, [], (err, upcoming) => {
              if (!err && upcoming) {
                upcoming.forEach((entry, index) => {
                  if (entry.user_email && !entry.notified) {
                    sendTurnApproachingEmail(entry.user_email, entry.token, index + 1)
                      .then(() => {
                        console.log(`Turn approaching email sent to ${entry.user_email} (token #${entry.token})`);
                        db.run(`UPDATE queue SET notified = 1 WHERE token = ?`, [entry.token]);
                      })
                      .catch((e) => console.error(`Failed to send approaching email:`, e.message));
                  }
                });
              }
            });

            res.json({ 
              message: "Skipped Token Out",
              currentToken: skippedToken, 
              remaining: countRow.remaining, 
              totalServed: statRow.total_served 
            });
          });
        });
      });
    });
  });
});

/* CURRENT TOKEN */
app.get("/current", (req, res) => {
  db.get(`SELECT current_token FROM stats WHERE id = 1`, [], (err, row) => {
    if (err) return res.status(500).json({ message: "Database error" });
    res.json({ currentToken: row ? row.current_token : 0 });
  });
});

/* QUEUE STATUS */
app.get("/queue-status", (req, res) => {
  db.get(`SELECT current_token, total_served FROM stats WHERE id = 1`, [], (err, statRow) => {
    if (err) return res.status(500).json({ message: "Database error" });
    
    db.all(`SELECT token FROM queue WHERE status = 'waiting' ORDER BY id ASC`, [], (err, rows) => {
      if (err) return res.status(500).json({ message: "Database error" });
      
      db.get(`SELECT COUNT(*) as skippedCount FROM queue WHERE status = 'skipped'`, [], (err, skipRow) => {
        if (err) return res.status(500).json({ message: "Database error" });

        const waitingList = rows.map(r => r.token);
        
        res.json({
          currentToken: statRow ? statRow.current_token : 0,
          queueLength: waitingList.length,
          totalServed: statRow ? statRow.total_served : 0,
          totalSkipped: skipRow ? skipRow.skippedCount : 0,
          waitingList: waitingList
        });
      });
    });
  });
});

/* RESET QUEUE (ADMIN) */
app.post("/reset", (req, res) => {
  db.serialize(() => {
    db.run(`DELETE FROM queue`);
    db.run(`UPDATE stats SET current_token = 0, total_served = 0 WHERE id = 1`);
    res.json({ message: "Queue has been reset" });
  });
});

/* ─── HISTORY: Get All Users ─── */
app.get("/history/users", (req, res) => {
  db.all(`SELECT id, name, email, role FROM users ORDER BY id DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ message: "Database error" });
    res.json({ users: rows });
  });
});

/* ─── HISTORY: Get All Tokens ─── */
app.get("/history/tokens", (req, res) => {
  db.all(`SELECT id, token, service_type, timestamp, status FROM queue ORDER BY id DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ message: "Database error" });
    res.json({ tokens: rows });
  });
});

app.listen(5000, () => {
  console.log("Backend running on http://localhost:5000");
});
