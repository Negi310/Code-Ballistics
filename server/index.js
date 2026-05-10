import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // For development, allow all origins
  }
});

// Basic Matchmaking Queue
let waitingPlayer = null;

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Join random queue
  socket.on('join_queue', (playerData) => {
    console.log(`${socket.id} joined queue with data:`, playerData);
    if (waitingPlayer && waitingPlayer.socket.id !== socket.id) {
      // Match found!
      const room = `room_${waitingPlayer.socket.id}_${socket.id}`;
      socket.join(room);
      waitingPlayer.socket.join(room);

      // Notify both players
      io.to(waitingPlayer.socket.id).emit('match_found', { 
        room, 
        opponentData: playerData,
        isPlayer1: true
      });
      io.to(socket.id).emit('match_found', { 
        room, 
        opponentData: waitingPlayer.playerData,
        isPlayer1: false
      });

      console.log(`Match started: ${room}`);
      waitingPlayer = null;
    } else {
      waitingPlayer = { socket, playerData };
    }
  });

  // Relay game events inside a room
  socket.on('game_event', (data) => {
    if (data.room) {
      // Broadcast to everyone in the room EXCEPT the sender
      socket.to(data.room).emit('game_event', data);
    }
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    if (waitingPlayer && waitingPlayer.socket.id === socket.id) {
      waitingPlayer = null;
    }
    // Ideally notify opponent in room if disconnecting during battle
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Backend server listening on port ${PORT}`);
});
