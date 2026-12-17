# Real-Time Chat Application

A real-time chat application built using Node.js, Express, MongoDB, TypeScript, and Socket.IO for the backend, with React, TypeScript, and Tailwind CSS on the frontend.

The application allows users to register, log in, manage user accounts, and communicate with each other in real time. It also stores chat history in MongoDB and provides basic statistics about users and messages.

## Prerequisites

Before running the project, make sure you have installed:

- Node.js (v18 or later)
- MongoDB (local installation or MongoDB Atlas)
- npm

## Getting Started

Follow the steps below to run the project on your local machine.

### 1. Backend Setup

Open a terminal and navigate to the backend folder:

```bash
cd backend
npm install
```

Create a `.env` file using the example configuration:

```bash
cp .env.example .env
```

Add your MongoDB connection string and JWT secret to the `.env` file.

Once everything is configured, start the backend:

```bash
npm run dev
```

The backend server will run at `http://localhost:5000`.

### 2. Frontend Setup

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
npm install
```

Create your frontend environment file:

```bash
cp .env.example .env
```

Start the development server:

```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`.

## Features

### Authentication and User Management

- User registration and login.
- JWT-based authentication.
- View the list of registered users.
- Get individual user details.
- Create, update, and delete user accounts.
- Role-based access for admin and regular users.

### Chat and Statistics

- Send and receive messages in real time using Socket.IO.
- Save chat messages in MongoDB.
- Retrieve previous chat history.
- View the total number of registered users and chat messages.

### Real-Time Events

The application uses Socket.IO to handle real-time communication through the following events:

- `user:join` – Notifies the server when a user connects to the chat.
- `message` – Handles incoming messages and saves them to MongoDB.
- `stats` – Sends updated user and message counts.

## API Endpoints
### Authentication and Users

- **POST `/api/auth/register`** – Create a new user account.
- **POST `/api/auth/login`** – Log in to an existing account.
- **GET `/api/users`** – View all registered users.
- **GET `/api/users/:id`** – Get details of a specific user.
- **POST `/api/users`** – Create a new user (admin only).
- **PUT `/api/users/:id`** – Update user information.
- **DELETE `/api/users/:id`** – Delete a user account.

### Chat and Statistics

- **GET `/api/messages`** – Retrieve chat messages stored in MongoDB.
- **GET `/api/stats`** – Get the total number of users and chat messages.

Authentication is required to access protected endpoints.
## Technologies Used

**Backend:** Node.js, Express.js, TypeScript, MongoDB, Mongoose, Socket.IO, JWT.

**Frontend:** React, TypeScript, Tailwind CSS, Socket.IO Client.

