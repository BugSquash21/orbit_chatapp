const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomInt } = require('node:crypto');
const { Server } = require('socket.io');

const publicRoot = path.resolve(__dirname, '..');
const staticFiles = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/js/client.js', ['js/client.js', 'text/javascript; charset=utf-8']],
  ['/googled79306d790f64cff.html', ['googled79306d790f64cff.html', 'text/html; charset=utf-8']]
]);
const localOrigins = ['http://localhost:5500', 'http://127.0.0.1:5500'];
const allowedOrigins = [...localOrigins, process.env.APP_ORIGIN].filter(Boolean);

const server = http.createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end('Method not allowed');
    return;
  }

  let pathname;
  try {
    pathname = new URL(request.url, 'http://localhost').pathname;
  } catch (error) {
    response.writeHead(400);
    response.end('Bad request');
    return;
  }

  if (pathname === '/health') {
    response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end('{"status":"ok"}');
    return;
  }

  const file = staticFiles.get(pathname);
  if (!file) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }

  const [relativePath, contentType] = file;
  fs.readFile(path.join(publicRoot, relativePath), (error, contents) => {
    if (error) {
      console.error(`Unable to serve ${relativePath}:`, error);
      if (!response.headersSent) {
        response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      response.end('Unable to serve file');
      return;
    }

    response.writeHead(200, {
      'Cache-Control': 'no-cache',
      'Content-Length': contents.length,
      'Content-Type': contentType
    });
    response.end(request.method === 'HEAD' ? undefined : contents);
  });
});

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST']
  }
});
const users = new Map();
const allowedReactions = new Set(['❤️', '🔥', '😂', '👍', '😮']);
const privateRooms = new Map();
const creatorRoomBySocket = new Map();
const pendingRoomBySocket = new Map();
const activeRoomBySocket = new Map();
const lounge = 'lounge';


const broadcastUsers = () => {
  io.emit('users-online', [...users.values()]);
};

const privateRoomName = code => `private:${code}`;

const closePrivateRoom = (code, initiatorId) => {
  const room = privateRooms.get(code);
  if (!room) {
    return;
  }

  privateRooms.delete(code);
  creatorRoomBySocket.delete(room.ownerId);
  const participantIds = new Set([room.ownerId, room.guestId, room.pendingGuestId].filter(Boolean));
  participantIds.forEach(id => {
    pendingRoomBySocket.delete(id);
    activeRoomBySocket.delete(id);
    const participant = io.sockets.sockets.get(id);
    if (!participant) {
      return;
    }

    participant.leave(privateRoomName(code));
    participant.join(lounge);
    if (id !== initiatorId) {
      participant.emit('private-room-ended', { code });
    }
  });
};

io.on('connection', socket => {
  socket.on('new-user-joined', name => {
    if (typeof name !== 'string' || !name.trim()) {
      return;
    }

    const cleanName = name.trim().slice(0, 32);
    const alreadyJoined = users.has(socket.id);
    users.set(socket.id, cleanName);
    if (!activeRoomBySocket.has(socket.id)) {
      socket.join(lounge);
    }
    if (!alreadyJoined) {
      socket.to(lounge).emit('user-joined', cleanName);
    }
    broadcastUsers();
  });

  socket.on('private-room-create', () => {
    if (!users.has(socket.id)) {
      return;
    }

    const existingCode = creatorRoomBySocket.get(socket.id);
    if (existingCode) {
      socket.emit('private-room-created', { code: existingCode });
      return;
    }

    let code;
    do {
      code = String(randomInt(0, 10000)).padStart(4, '0');
    } while (privateRooms.has(code));

    privateRooms.set(code, { ownerId: socket.id, guestId: null, pendingGuestId: null });
    creatorRoomBySocket.set(socket.id, code);
    socket.emit('private-room-created', { code });
  });

  socket.on('private-room-request', code => {
    if (!users.has(socket.id) || typeof code !== 'string' || !/^\d{4}$/.test(code)) {
      socket.emit('private-room-error', 'Enter a valid four-digit code.');
      return;
    }
    if (creatorRoomBySocket.has(socket.id) || pendingRoomBySocket.has(socket.id) || activeRoomBySocket.has(socket.id)) {
      socket.emit('private-room-error', 'Close your current private room before joining another.');
      return;
    }

    const room = privateRooms.get(code);
    if (!room || room.ownerId === socket.id) {
      socket.emit('private-room-error', 'That room is unavailable. Check the code and try again.');
      return;
    }
    if (room.guestId || room.pendingGuestId) {
      socket.emit('private-room-error', 'That room is busy right now.');
      return;
    }

    room.pendingGuestId = socket.id;
    pendingRoomBySocket.set(socket.id, code);
    io.to(room.ownerId).emit('private-room-requested', {
      code,
      requesterId: socket.id,
      requesterName: users.get(socket.id)
    });
    socket.emit('private-room-pending', { code });
  });

  socket.on('private-room-approve', payload => {
    const code = creatorRoomBySocket.get(socket.id);
    const room = code && privateRooms.get(code);
    if (!room || room.ownerId !== socket.id || room.pendingGuestId !== payload?.requesterId) {
      return;
    }

    const guestId = room.pendingGuestId;
    const guest = io.sockets.sockets.get(guestId);
    const guestName = users.get(guestId);
    if (!guest || !guestName) {
      room.pendingGuestId = null;
      pendingRoomBySocket.delete(guestId);
      socket.emit('private-room-request-cancelled');
      return;
    }

    room.pendingGuestId = null;
    room.guestId = guestId;
    pendingRoomBySocket.delete(guestId);
    activeRoomBySocket.set(socket.id, code);
    activeRoomBySocket.set(guestId, code);
    socket.leave(lounge);
    guest.leave(lounge);
    socket.join(privateRoomName(code));
    guest.join(privateRoomName(code));
    socket.emit('private-room-joined', { code, peerName: guestName, isCreator: true });
    guest.emit('private-room-joined', { code, peerName: users.get(socket.id), isCreator: false });
  });

  socket.on('private-room-decline', payload => {
    const code = creatorRoomBySocket.get(socket.id);
    const room = code && privateRooms.get(code);
    if (!room || room.ownerId !== socket.id || room.pendingGuestId !== payload?.requesterId) {
      return;
    }

    const guestId = room.pendingGuestId;
    room.pendingGuestId = null;
    pendingRoomBySocket.delete(guestId);
    io.to(guestId).emit('private-room-declined', { code });
  });

  socket.on('private-room-close', () => {
    const code = creatorRoomBySocket.get(socket.id);
    if (!code) {
      return;
    }

    closePrivateRoom(code, socket.id);
    socket.emit('private-room-closed');
  });

  socket.on('private-room-leave', () => {
    const code = activeRoomBySocket.get(socket.id);
    if (!code) {
      return;
    }

    closePrivateRoom(code, socket.id);
    socket.emit('private-room-left');
  });

  socket.on('send', payload => {
    const sender = users.get(socket.id);
    if (!sender) {
      return;
    }

    const message = typeof payload === 'string' ? payload : payload?.message;
    if (typeof message !== 'string' || !message.trim()) {
      return;
    }

    const id = typeof payload === 'object' && typeof payload.id === 'string'
      ? payload.id
      : `${Date.now()}-${socket.id}`;
    const code = activeRoomBySocket.get(socket.id);
    const recipients = code ? socket.to(privateRoomName(code)) : socket.to(lounge);
    recipients.emit('receive', {
      id,
      message: message.trim().slice(0, 1000),
      name: sender
    });
  });

  socket.on('typing', payload => {
    const sender = users.get(socket.id);
    if (!sender || typeof payload?.isTyping !== 'boolean') {
      return;
    }

    const code = activeRoomBySocket.get(socket.id);
    const recipients = code ? socket.to(privateRoomName(code)) : socket.to(lounge);
    recipients.emit('typing', {
      id: socket.id,
      name: sender,
      isTyping: payload.isTyping
    });
  });

  socket.on('message-reaction', payload => {
    const sender = users.get(socket.id);
    if (!sender || typeof payload?.messageId !== 'string' ||
      !allowedReactions.has(payload.emoji) ||
      !['set', 'remove'].includes(payload.action)) {
      return;
    }

    const code = activeRoomBySocket.get(socket.id);
    const recipients = code ? socket.to(privateRoomName(code)) : socket.to(lounge);
    recipients.emit('message-reaction', {
      messageId: payload.messageId,
      emoji: payload.emoji,
      action: payload.action,
      sender
    });
  });

  socket.on('disconnect', () => {
    const pendingCode = pendingRoomBySocket.get(socket.id);
    const pendingRoom = pendingCode && privateRooms.get(pendingCode);
    if (pendingRoom?.pendingGuestId === socket.id) {
      pendingRoom.pendingGuestId = null;
      pendingRoomBySocket.delete(socket.id);
      io.to(pendingRoom.ownerId).emit('private-room-request-cancelled');
    }

    const privateCode = creatorRoomBySocket.get(socket.id) || activeRoomBySocket.get(socket.id);
    if (privateCode) {
      closePrivateRoom(privateCode, socket.id);
    }

    const sender = users.get(socket.id);
    if (!sender) {
      return;
    }

    users.delete(socket.id);
    socket.to(lounge).emit('user-left', sender);
    socket.to(lounge).emit('typing', {
      id: socket.id,
      name: sender,
      isTyping: false
    });
    broadcastUsers();
  });
});

const port = Number(process.env.PORT) || 5000;
server.listen(port, '0.0.0.0', () => {
  console.log(`Orbit is listening on port ${port}`);
});
