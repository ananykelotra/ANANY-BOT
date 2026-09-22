const express = require('express');
const cors = require('cors');
require('dotenv').config(); 

// --- SETUP GROQ AI ---
const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const model = 'llama-3.3-70b-versatile';

const app = express();
const PORT = process.env.PORT || 3001;

// Allow the frontend to talk to this backend
app.use(cors({
    origin: '*', 
    methods: ['GET', 'POST'],
    credentials: true
}));
app.use(express.json()); 

// Simple check to see if server is alive
app.get('/', (req, res) => {
    res.send("🤖 AI Chatbot Server is Running!");
});

// --- THE CHAT ROUTE ---
app.post('/api/chat', async (req, res) => {
    const { prompt, history = [] } = req.body; 
    if (!prompt) return res.status(400).send({ message: "Prompt is required." });

    try {
        // Convert history to Groq format
        const conversationHistory = history.map(msg => ({
            role: msg.role === 'model' ? 'assistant' : 'user',
            content: msg.text
        }));
        
        // Add the new message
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
        res.status(500).json({ message: "Failed to communicate with AI." });
    }
});

// Start Server (Local & Vercel compatible)
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

module.exports = app;