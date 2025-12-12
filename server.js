// server.js - Complete Working Server
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// Serve static files
app.use(express.static(__dirname));

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/chat.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'chat.html'));
});

// Test endpoint
app.get('/test', (req, res) => {
    res.json({ 
        status: 'Server is running!', 
        time: new Date(),
        message: 'STRANGERS CHAT Ready'
    });
});

// Store data
let users = [];
let messages = [];

// Socket.io connection
io.on('connection', (socket) => {
    console.log('✅ New user connected:', socket.id);
    
    // User joins
    socket.on('join', (username) => {
        const cleanUsername = (username || 'Stranger').trim().substring(0, 20);
        
        const user = {
            id: socket.id,
            username: cleanUsername,
            online: true,
            joinedAt: new Date()
        };
        
        users.push(user);
        socket.username = cleanUsername;
        
        console.log(`👤 ${cleanUsername} joined (Total: ${users.length})`);
        
        // Welcome user
        socket.emit('welcome', {
            message: `Welcome to STRANGERS CHAT, ${cleanUsername}!`,
            users: users,
            messages: messages.slice(-50)
        });
        
        // Notify others
        socket.broadcast.emit('userJoined', {
            username: cleanUsername,
            message: `${cleanUsername} entered the void`,
            usersCount: users.length
        });
        
        // Update all
        io.emit('updateUsers', users);
    });
    
    // Handle messages
    socket.on('sendMessage', (data) => {
        if (!socket.username) return;
        
        const text = (data.text || '').trim().substring(0, 500);
        if (!text) return;
        
        const message = {
            id: Date.now(),
            username: socket.username,
            userId: socket.id,
            text: text,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            timestamp: new Date()
        };
        
        console.log(`💬 ${socket.username}: ${text}`);
        
        // Store message
        messages.push(message);
        
        // Keep only 100 messages
        if (messages.length > 100) {
            messages.shift();
        }
        
        // Send to everyone
        io.emit('newMessage', message);
    });
    
    // Typing indicator
    socket.on('typing', () => {
        if (socket.username) {
            socket.broadcast.emit('userTyping', {
                username: socket.username
            });
        }
    });
    
    socket.on('stopTyping', () => {
        socket.broadcast.emit('userStoppedTyping');
    });
    
    // Disconnect
    socket.on('disconnect', () => {
        console.log('❌ User disconnected:', socket.id);
        
        const userIndex = users.findIndex(u => u.id === socket.id);
        if (userIndex !== -1) {
            const username = users[userIndex].username;
            users.splice(userIndex, 1);
            
            socket.broadcast.emit('userLeft', {
                username: username,
                message: `${username} vanished into darkness`,
                usersCount: users.length
            });
            
            io.emit('updateUsers', users);
        }
    });
});

// Start server
const PORT = 3000;
server.listen(PORT, () => {
    console.log('='.repeat(60));
    console.log('🚀 STRANGERS CHAT SERVER STARTED SUCCESSFULLY!');
    console.log('='.repeat(60));
    console.log(`🌐 Local: http://localhost:${PORT}`);
    console.log(`🔧 Test: http://localhost:${PORT}/test`);
    console.log(`💬 Chat: http://localhost:${PORT}/chat.html`);
    console.log('='.repeat(60));
    console.log('📁 Serving files from:', __dirname);
    console.log('✅ Server ready! Open browser and start chatting.');
    console.log('='.repeat(60));
});