export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export interface ChatItem {
  id: string;
  type: 'message' | 'system';
  senderId?: string;
  senderName?: string;
  text: string;
  createdAt: string;
}

export interface Stats {
  totalChats: number;
  totalUsers: number;
}
