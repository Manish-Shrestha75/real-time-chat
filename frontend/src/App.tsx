import { FormEvent, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { ChatItem, Stats, User } from './types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface ApiMessage {
  _id: string;
  sender: string;
  senderName: string;
  text: string;
  createdAt: string;
}

const toChatItem = (m: ApiMessage): ChatItem => ({
  id: m._id,
  type: 'message',
  senderId: m.sender,
  senderName: m.senderName,
  text: m.text,
  createdAt: m.createdAt,
});

export default function App() {
  const [token, setToken] = useState<string>(() => localStorage.getItem('token') || '');
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? (JSON.parse(saved) as User) : null;
  });

  // Auth form state
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Chat state
  const [items, setItems] = useState<ChatItem[]>([]);
  const [stats, setStats] = useState<Stats>({ totalChats: 0, totalUsers: 0 });
  const [text, setText] = useState('');

  const socketRef = useRef<Socket | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [items]);

  useEffect(() => {
    if (!token || !user) return;

    const headers = { Authorization: `Bearer ${token}` };

    fetch(`${API_URL}/api/messages`, { headers })
      .then((res) => (res.ok ? res.json() : []))
      .then((data: ApiMessage[]) => {
        setItems(data.map(toChatItem));
      })
      .catch(() => setError('Failed to load chat history'));

    fetch(`${API_URL}/api/stats`, { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Stats | null) => {
        if (data) setStats(data);
      })
      .catch(() => {});

    const socket = io(API_URL, { auth: { token } });
    socketRef.current = socket;

    socket.on('message', (msg: ApiMessage) => {
      setItems((prev) => [...prev, toChatItem(msg)]);
    });

    socket.on(
      'user:join',
      (payload: { userId: string; name: string; message: string; createdAt: string }) => {
        setItems((prev) => [
          ...prev,
          {
            id: `join-${payload.userId}-${payload.createdAt}`,
            type: 'system',
            text: payload.message,
            createdAt: payload.createdAt,
          },
        ]);
      }
    );

    socket.on('stats', (newStats: Stats) => {
      setStats(newStats);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, user]);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    const body = isRegister ? { name, email, password } : { email, password };

    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Authentication failed');
        return;
      }
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
    } catch {
      setError('Could not connect to server');
    }
  };

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !socketRef.current) return;
    socketRef.current.emit('message', { text: text.trim() });
    setText('');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setItems([]);
  };

  if (!token || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-3xl">
          {/* White Card */}
          <div className="border border-neutral-200 bg-white">
            {/* Tabs */}
            <div className="flex border-b border-neutral-200 px-6">
              <button
                type="button"
                onClick={() => {
                  setIsRegister(false);
                  setError('');
                }}
                className={`px-4 py-4 text-xs font-semibold tracking-wider uppercase transition ${
                  !isRegister
                    ? 'border-b-2 border-[#4caf50] text-[#4caf50]'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRegister(true);
                  setError('');
                }}
                className={`px-4 py-4 text-xs font-semibold tracking-wider uppercase transition ${
                  isRegister
                    ? 'border-b-2 border-[#4caf50] text-[#4caf50]'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Register
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleAuth} className="mx-auto max-w-xs space-y-4 px-4 py-16">
              {error && (
                <p className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                  {error}
                </p>
              )}

              {isRegister && (
                <div>
                  <label className="mb-1 block text-xs text-neutral-600">Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full rounded-sm border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm outline-none focus:border-[#4caf50] focus:bg-white"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs text-neutral-600">E-mail</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-sm border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm outline-none focus:border-[#4caf50] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-neutral-600">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full rounded-sm border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm outline-none focus:border-[#4caf50] focus:bg-white"
                />
              </div>

              <button
                type="submit"
                className="mt-2 w-full rounded-sm bg-[#4caf50] py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#43a047]"
              >
                {isRegister ? 'Register' : 'Login'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-3xl">
        {/* Top Bar */}
        <div className="mb-3 flex items-center justify-end gap-4 px-1 text-xs text-neutral-600">
          <span>{user.name}</span>
          <button
            onClick={handleLogout}
            className="font-medium text-[#4caf50] hover:underline"
          >
            Logout
          </button>
        </div>

        {/* White Card */}
        <div className="flex h-[75vh] flex-col border border-neutral-200 bg-white">
          {/* Card Header */}
          <div className="flex items-center justify-between border-b border-neutral-200 px-6">
            <span className="border-b-2 border-[#4caf50] px-2 py-4 text-xs font-semibold tracking-wider text-[#4caf50] uppercase">
              Messages
            </span>
            <div className="flex items-center gap-4 text-xs text-neutral-500">
              <span>Users: {stats.totalUsers}</span>
              <span>Chats: {stats.totalChats}</span>
            </div>
          </div>

          {/* List of messages */}
          <main className="flex-1 space-y-3 overflow-y-auto p-6">
            {items.length === 0 && (
              <p className="py-12 text-center text-xs text-neutral-400">
                No messages yet. Start the conversation.
              </p>
            )}

            {items.map((item) =>
              item.type === 'system' ? (
                <div key={item.id} className="py-1 text-center text-xs text-neutral-400">
                  {item.text}
                </div>
              ) : (
                <div
                  key={item.id}
                  className={`flex flex-col ${
                    item.senderId === user.id ? 'items-end' : 'items-start'
                  }`}
                >
                  <span className="mb-1 text-[11px] text-neutral-400">
                    {item.senderName}
                  </span>
                  <div
                    className={`max-w-sm rounded-sm px-3.5 py-2 text-sm ${
                      item.senderId === user.id
                        ? 'bg-[#4caf50] text-white'
                        : 'border border-neutral-200 bg-neutral-50 text-neutral-800'
                    }`}
                  >
                    {item.text}
                  </div>
                </div>
              )
            )}
            <div ref={bottomRef} />
          </main>

          {/* Input box */}
          <form
            onSubmit={handleSend}
            className="flex gap-2 border-t border-neutral-200 p-4"
          >
            <input
              type="text"
              placeholder="Write a message..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="flex-1 rounded-sm border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm outline-none focus:border-[#4caf50] focus:bg-white"
            />
            <button
              type="submit"
              className="rounded-sm bg-[#4caf50] px-6 py-2 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#43a047]"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
