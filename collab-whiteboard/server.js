const express = require('express');
const http = require('http');
const socketIO = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

app.use(express.static(__dirname + '/public'));

let userCount = 0;

io.on('connection', socket => {
  userCount++;
  io.emit('userCount', userCount);
  console.log(`User connected. Total: ${userCount}`);

  socket.on('draw', data => {
    socket.broadcast.emit('draw', data);
  });

  socket.on('clear', () => {
    io.emit('clear');
  });

  socket.on('syncHistory', history => {
    socket.broadcast.emit('syncHistory', history);
  });

  socket.on('disconnect', () => {
    userCount--;
    io.emit('userCount', userCount);
    console.log(`User disconnected. Total: ${userCount}`);
  });
});

server.listen(3000, () => {
  console.log('Server running at http://localhost:3000');
});