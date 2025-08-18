const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json({ limit: '10mb' }));

// Serve index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Save drawing to server
app.post('/save', (req, res) => {
  const base64Data = req.body.image.replace(/^data:image\/png;base64,/, '');
  fs.writeFile('drawing.png', base64Data, 'base64', (err) => {
    if (err) return res.status(500).send('Error saving image');
    res.send('Saved!');
  });
});

// Socket.IO logic
io.on('connection', (socket) => {
  console.log('A user connected');
  io.emit('userCount', io.engine.clientsCount);

  socket.on('draw', (data) => {
    socket.broadcast.emit('draw', data);
  });

  socket.on('clear', () => {
    socket.broadcast.emit('clear');
  });

  socket.on('disconnect', () => {
    console.log('A user disconnected');
    io.emit('userCount', io.engine.clientsCount);
  });
});

// Start server
server.listen(3000, () => {
  console.log('Server running at http://localhost:3000');
});
