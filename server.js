// Minimal WebRTC signaling server
// Job: help two peers exchange SDP offers/answers + ICE candidates,
// then get out of the way. No chat messages ever pass through this server.

const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const wss = new WebSocketServer({ port: PORT });

// roomId -> Set of connected sockets (max 2 for a 1:1 chat)
const rooms = new Map();

wss.on('connection', (socket) => {
  let joinedRoom = null;

  socket.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return; // ignore malformed messages
    }

    if (msg.type === 'join') {
      const roomId = msg.room;
      if (!rooms.has(roomId)) rooms.set(roomId, new Set());
      const room = rooms.get(roomId);

      if (room.size >= 2) {
        socket.send(JSON.stringify({ type: 'room-full' }));
        return;
      }

      room.add(socket);
      joinedRoom = roomId;

      // Tell this peer whether they're first (offerer) or second (answerer)
      socket.send(JSON.stringify({
        type: 'joined',
        initiator: room.size === 1,
      }));

      // If a second peer just joined, tell the first peer to start the offer
      if (room.size === 2) {
        for (const peer of room) {
          peer.send(JSON.stringify({ type: 'ready' }));
        }
      }
      return;
    }

    // Relay signaling payloads (offer/answer/ice-candidate) to the other peer in the room
    if (['offer', 'answer', 'ice-candidate'].includes(msg.type)) {
      const room = rooms.get(joinedRoom);
      if (!room) return;
      for (const peer of room) {
        if (peer !== socket) {
          peer.send(JSON.stringify(msg));
        }
      }
    }
  });

  socket.on('close', () => {
    if (joinedRoom && rooms.has(joinedRoom)) {
      const room = rooms.get(joinedRoom);
      room.delete(socket);
      // Let the remaining peer know
      for (const peer of room) {
        peer.send(JSON.stringify({ type: 'peer-left' }));
      }
      if (room.size === 0) rooms.delete(joinedRoom);
    }
  });
});

console.log(`Signaling server running on ws://localhost:${PORT}`);
