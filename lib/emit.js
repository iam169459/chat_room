export function emitToUser(userId, event, data) {
  const io = globalThis.__io;
  if (io) io.to(`user:${userId}`).emit(event, data);
}

export function emitToRoom(roomId, event, data) {
  const io = globalThis.__io;
  if (io) io.to(`room:${roomId}`).emit(event, data);
}

export function isOnline(userId) {
  const set = globalThis.__onlineUsers;
  return set ? set.has(userId) : false;
}
