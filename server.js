const players = playersArray(roomId);
      cb?.({ success: true, roomId, players });
      io.to(roomId).emit('playersUpdate', players);
      console.log(👤 ${socket.id} (${name || 'Player'}) joined room ${roomId});
    } catch (e) {
      console.error('joinRoom error:', e);
      cb?.({ success: false, error: 'internal error' });
    }
  }

  // Пересылка игровых действий
  socket.on('gameAction', (action) => {
    const roomId = socket.data.roomId;
    if (!roomId) return;
    socket.to(roomId).emit('gameAction', {
      from: socket.id,
      name: socket.data.name,
      action
    });
  });

  // Ручной ping (для предотвращения "сна" из клиента)
  socket.on('ping', (cb) => {
    if (typeof cb === 'function') cb({ pong: Date.now() });
  });

  // Выход из комнаты вручную
  socket.on('leaveRoom', () => {
    const roomId = socket.data.roomId;
    if (!roomId) return;
    leaveCurrentRoom(socket, roomId);
  });

  socket.on('disconnect', (reason) => {
    console.log('❌ disconnect:', socket.id, 'reason:', reason);
    const roomId = socket.data.roomId;
    if (roomId) leaveCurrentRoom(socket, roomId);
  });

  socket.on('error', (err) => {
    console.error('socket error:', socket.id, err);
  });
});

function leaveCurrentRoom(socket, roomId) {
  const room = rooms.get(roomId);
  if (!room) return;

  room.delete(socket.id);
  socket.leave(roomId);
  socket.data.roomId = null;

  if (room.size === 0) {
    rooms.delete(roomId);
    console.log(🗑️ room ${roomId} deleted (empty));
  } else {
    io.to(roomId).emit('playersUpdate', playersArray(roomId));
  }
}

// ⚠️ КРИТИЧНО: Render сам задаёт PORT через переменную окружения
const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

server.listen(PORT, HOST, () => {
  console.log(🚀 Server listening on ${HOST}:${PORT});
  console.log(   Environment: ${process.env.NODE_ENV || 'development'});
});

// Обработка фатальных ошибок, чтобы сервер не падал молча
process.on('unhandledRejection', (reason) => {
  console.error('unhandledRejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('uncaughtException:', err);
  // Не выходим — Render перезапустит сервис, но лучше залогировать
});