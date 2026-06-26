# Profile Registry & Asset Vault

A lightweight, high-performance web application to collect user profile details along with image file uploads and persist them in a local SQLite database using native SQL queries. Built using a raw Node.js backend (no external web frameworks like Express).

## 🚀 Features

- **Form Capture**: Capture Name, Email, Bio, and Profile Image.
- **Drag & Drop Upload Zone**: Fully custom image upload area with drag-and-drop mechanics and instant previews.
- **Form Validation**: Strict client-side and server-side checks for input values, file types, and size limits (max 5MB).
- **No-Framework Backend**: Built using the native Node.js `http` module for routing and file serving.
- **SQL Integration**: Persistent local storage using the `sqlite3` database driver.
- **Responsive Premium UI**: Glassmorphic dark theme built with modern CSS variables, fluid transitions, and glowing visual elements.

## 🛠️ Tech Stack

- **Frontend**: HTML5, Vanilla CSS3, Javascript (ES6), FontAwesome Icons, Google Fonts (Outfit).
- **Backend**: Native Node.js HTTP Server.
- **Multipart Form Parser**: `formidable` library.
- **Database**: SQLite3.

## 📂 Project Structure

```
├── public/                 # Static frontend files
│   ├── uploads/            # Directory where user images are stored
│   ├── app.js              # Frontend logic (AJAX, validations, drag-drop)
│   ├── index.html          # Main HTML structure
│   └── style.css           # Premium styling & dark-theme setup
├── .gitignore              # Files excluded from git tracking
├── database.sqlite         # SQLite database file (auto-generated)
├── package.json            # Node project configuration and dependencies
└── server.js               # Raw Node.js backend server
```

## 💻 Setup & Installation

Follow these steps to run the project locally on your machine:

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed (v16 or higher recommended).

### 2. Install Dependencies
Extract the project archive, open your terminal in the project directory, and run:
```bash
npm install
```

### 3. Start the Server
Run the start script to boot up the Node.js server:
```bash
npm start
```
The server will start on: **`http://localhost:3000`**

### 4. Direct Database Verification
To inspect the database entries directly from your command line without the web interface, run:
```bash
node -e "const sqlite = require('sqlite3').verbose(); const db = new sqlite.Database('database.sqlite'); db.all('SELECT * FROM users', [], (err, rows) => { console.log(err || rows); db.close(); });"
```
