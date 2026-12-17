import http from 'http';
import jwt from 'jsonwebtoken';
import { Server, Socket } from 'socket.io';
import { AuthUser, getJwtSecret } from './middleware/auth';
import { Message } from './models/Message';
import { User } from './models/User';

let ioInstance: Server | null = null;

export const getStats = async (): Promise<{ totalChats: number; totalUsers: number }> => {
  const [totalChats, totalUsers] = await Promise.all([
    Message.countDocuments(),
    User.countDocuments(),
  ]);
  return { totalChats, totalUsers };
};

export const emitStats = async (): Promise<void> => {
  if (!ioInstance) return;
  const stats = await getStats();
  ioInstance.emit('stats', stats);
};

export const initSocket = (server: http.Server): Server => {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
    },
  });

  ioInstance = io;

  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) {
      return next(new Error('Authentication error: missing token'));
    }

    try {
      const decoded = jwt.verify(token, getJwtSecret()) as AuthUser;
      socket.data.user = decoded;
      next();
    } catch {
      next(new Error('Authentication error: invalid token'));
    }
  });

  io.on('connection', async (socket: Socket) => {
    const user = socket.data.user as AuthUser;

    // Broadcast live user join event
    io.emit('user:join', {
      userId: user.id,
      name: user.name,
      message: `${user.name} joined the chat`,
      createdAt: new Date().toISOString(),
    });

    await emitStats();

    // Listen for incoming chat messages, save to MongoDB, and emit live
    socket.on('message', async (payload: { text?: string }) => {
      const text = payload?.text?.trim();
      if (!text) return;

      const saved = await Message.create({
        sender: user.id,
        senderName: user.name,
        text,
      });

      io.emit('message', {
        _id: saved._id,
        sender: saved.sender,
        senderName: saved.senderName,
        text: saved.text,
        createdAt: saved.createdAt,
      });

      await emitStats();
    });
  });

  return io;
};
