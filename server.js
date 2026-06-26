const http = require('http');
const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const formidable = require('formidable');

const PORT = process.env.PORT || 3000;

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// 1. Initialize SQLite Database
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error connecting to database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        // Create table if it doesn't exist
        db.run(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                bio TEXT,
                image_path TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `, (err) => {
            if (err) {
                console.error('Error creating table:', err.message);
            } else {
                console.log('Users table ready.');
            }
        });
    }
});

// MIME Types for Static File Server
const mimeTypes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.json': 'application/json'
};

// Helper function to serve static files
function serveStaticFile(filePath, res) {
    fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'File Not Found' }));
            return;
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = mimeTypes[ext] || 'application/octet-stream';

        res.writeHead(200, { 'Content-Type': contentType });
        const stream = fs.createReadStream(filePath);
        stream.pipe(res);
    });
}

// 2. Create native Node.js HTTP Server
const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const method = req.method;

    // --- GET /api/users ---
    if (url.pathname === '/api/users' && method === 'GET') {
        const sql = `SELECT * FROM users ORDER BY created_at DESC`;
        db.all(sql, [], (err, rows) => {
            if (err) {
                console.error('Database query error:', err.message);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Failed to fetch users from database.' }));
                return;
            }
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ users: rows }));
        });
        return;
    }

    // --- POST /api/users ---
    if (url.pathname === '/api/users' && method === 'POST') {
        // Configure formidable
        const form = new formidable.IncomingForm({
            uploadDir: uploadDir,
            keepExtensions: true,
            maxFileSize: 5 * 1024 * 1024, // 5MB limit
            multiples: false
        });

        form.parse(req, (err, fields, files) => {
            if (err) {
                console.error('Formidable parsing error:', err);
                let statusCode = 400;
                let errMsg = 'Failed to parse form data.';
                if (err.message && err.message.includes('maxFileSize')) {
                    errMsg = 'File is too large. Max size is 5MB.';
                }
                res.writeHead(statusCode, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: errMsg }));
                return;
            }

            // Extract fields (handling arrays which formidable v3 produces)
            const name = Array.isArray(fields.name) ? fields.name[0] : fields.name;
            const email = Array.isArray(fields.email) ? fields.email[0] : fields.email;
            const bio = Array.isArray(fields.bio) ? fields.bio[0] : fields.bio;
            const file = Array.isArray(files.image) ? files.image[0] : files.image;

            // Form validation
            if (!name || !name.trim()) {
                if (file && file.filepath) fs.unlink(file.filepath, () => {});
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Name is required.' }));
                return;
            }
            if (!email || !email.trim()) {
                if (file && file.filepath) fs.unlink(file.filepath, () => {});
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Email is required.' }));
                return;
            }
            if (!file || !file.filepath) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Profile image is required.' }));
                return;
            }

            // File type validation
            const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
            if (!allowedMimeTypes.includes(file.mimetype)) {
                fs.unlink(file.filepath, () => {});
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid file type. Only JPEG, PNG, GIF, and WEBP images are allowed.' }));
                return;
            }

            // Relativized path to store in database (accessible via static file serving)
            const imagePath = `/uploads/${path.basename(file.filepath)}`;

            // Insert into Database
            const sql = `INSERT INTO users (name, email, bio, image_path) VALUES (?, ?, ?, ?)`;
            db.run(sql, [name.trim(), email.trim(), bio ? bio.trim() : '', imagePath], function (dbErr) {
                if (dbErr) {
                    console.error('Database insertion error:', dbErr.message);
                    fs.unlink(file.filepath, () => {});
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Failed to save profile in database.' }));
                    return;
                }

                res.writeHead(201, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({
                    message: 'Profile saved successfully!',
                    user: {
                        id: this.lastID,
                        name: name.trim(),
                        email: email.trim(),
                        bio: bio ? bio.trim() : '',
                        imagePath
                    }
                }));
            });
        });
        return;
    }

    // --- Serve Uploaded Files ---
    if (url.pathname.startsWith('/uploads/')) {
        const relativePath = decodeURIComponent(url.pathname);
        const filePath = path.join(__dirname, 'public', relativePath);
        serveStaticFile(filePath, res);
        return;
    }

    // --- Serve Other Static Assets (HTML, CSS, JS, etc.) ---
    let safePath = decodeURIComponent(url.pathname);
    if (safePath === '/') {
        safePath = '/index.html';
    }
    const filePath = path.join(__dirname, 'public', safePath);
    serveStaticFile(filePath, res);
});

// Start the server
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
