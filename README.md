# BlackCoffee ☕

A real-time chat application built using the MERN stack.

BlackCoffee supports private conversations and group messaging, with real-time communication powered by Socket.IO.

## Live Demo

[https://blackcoffee-w47a.onrender.com](https://blackcoffee-w47a.onrender.com)

## Source Code

[https://github.com/hello-utkarshc/BlackCoffee](https://github.com/hello-utkarshc/BlackCoffee)

## Features

- User registration and login
- JWT-based authentication using HTTP-only cookies
- Private one-to-one conversations
- Group conversations
- Real-time messaging with Socket.IO
- Online user status
- Typing indicators
- Message delivery and read status
- Image sharing through Cloudinary
- Group member management
- Group administration and ownership management
- Unread message tracking
- Responsive React interface

## Tech Stack

### Frontend
- React
- Vite
- Redux Toolkit
- React Router
- Tailwind CSS
- Axios
- Socket.IO Client

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- Socket.IO
- JSON Web Tokens
- bcryptjs
- Multer
- Cloudinary

## Project Structure

```text
BlackCoffee/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── socket/
│   └── index.js
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── customHooks/
│       ├── pages/
│       └── redux/
│
├── .gitignore
└── README.md
```

## Run Locally

### Prerequisites

- Node.js and npm
- MongoDB database
- Cloudinary account

### 1. Clone the repository

```bash
git clone https://github.com/hello-utkarshc/BlackCoffee.git
cd BlackCoffee
```

### 2. Configure backend environment

Create a `backend/.env` file with the following variables:

```env
PORT=8000
CLIENT_URL=http://localhost:5173
MONGODB_URL=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLOUD_NAME=your_cloudinary_cloud_name
API_KEY=your_cloudinary_api_key
API_SECRET=your_cloudinary_api_secret
NODE_ENV=development
```

Never commit your `.env` file or expose your credentials.

### 3. Start the backend

```bash
cd backend
npm install
npm run dev
```

### 4. Start the frontend

Open another terminal from the project root:

```bash
cd BlackCoffee/frontend
npm install
npm run dev
```

Open the local Vite URL displayed in your terminal.

## Deployment

Live application: [https://blackcoffee-w47a.onrender.com](https://blackcoffee-w47a.onrender.com)

Configure the required environment variables in your deployment environment.

## Security

- Passwords are hashed using bcryptjs.
- Authentication uses JWT stored in HTTP-only cookies.
- Sensitive credentials are supplied through environment variables.
- Password fields are excluded from JSON serialization.

## Author

**Utkarsh Chaubey**

B.Tech Information Technology