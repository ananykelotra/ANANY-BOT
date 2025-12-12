const express = require('express');
const cors = require('cors');
const mysql = require('mysql2'); // Import MySQL
require('dotenv').config(); 

// --- 1. SETUP GROQ AI ---
const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const model = 'llama-3.3-70b-versatile';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: 'http://localhost:3000' })); 
app.use(express.json()); 

// --- 2. SETUP MYSQL DATABASE CONNECTION ---
// Update 'password' with YOUR MySQL password (leave empty '' if none)
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Anany@19', // <--- PUT YOUR MYSQL PASSWORD HERE IF YOU HAVE ONE
    database: 'chatbot_app'
});

db.connect((err) => {
    if (err) {
        console.error('❌ Database connection failed:', err);
    } else {
        console.log('✅ Connected to MySQL Database');
    }
});
app.get('/',async (req,res)=>{
    res.status(200).json({ message: 'API is working' });
})

// --- 3. REGISTRATION ROUTE ---
app.post('/api/register', (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ message: "All fields are required" });
    }

    // Insert user into database
    const sql = "INSERT INTO users (name, email, password) VALUES (?, ?, ?)";
    db.query(sql, [name, email, password], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: "Registration failed (Email might already exist)" });
        }
        res.status(201).json({ message: "User registered successfully!" });
    });
});

// --- 4. LOGIN ROUTE ---
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    const sql = "SELECT * FROM users WHERE email = ? AND password = ?";
    db.query(sql, [email, password], (err, results) => {
        if (err) return res.status(500).json({ message: "Server error" });

        if (results.length > 0) {
            // User found!
            res.status(200).json({ message: "Login successful", user: results[0] });
        } else {
            // User not found or wrong password
            res.status(401).json({ message: "Invalid email or password" });
        }
    });
});

// --- 5. CHAT ROUTE (Groq) ---
app.post('/api/chat', async (req, res) => {
    const { prompt, history = [] } = req.body; 
    if (!prompt) return res.status(400).send({ message: "Prompt is required." });

    try {
        const conversationHistory = history.map(msg => ({
            role: msg.role === 'model' ? 'assistant' : 'user',
            content: msg.text
        }));
        const messages = [...conversationHistory, { role: "user", content: prompt }];

        const chatCompletion = await groq.chat.completions.create({
            messages: messages,
            model: model,
            temperature: 1,
            max_tokens: 1024,
        });

        const aiResponseText = chatCompletion.choices[0]?.message?.content || "";
        res.status(200).json({ response: aiResponseText });

    } catch (error) {
        console.error("Groq API Error:", error);
        res.status(500).json({ message: "Failed to communicate with Groq AI." });
    }
});

app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
});