
# 🔐 Secure Student Management System

A full-stack Student Management application built using React.js, Node.js, Express.js, and JWT (JSON Web Token) authentication.

The application demonstrates secure user authentication and protected API endpoints for managing student records.

## 🌐 Live Demo

**Frontend:** https://jwt-student-app-1.onrender.com

**Backend:** https://jwt-student-app-804d.onrender.com

## ✨ Features

- User login with JWT authentication
- Password hashing using bcrypt
- Protected API routes
- Retrieve student records
- Add new students
- Delete existing students
- Token-based authorization

## 🛠️ Tech Stack

### Frontend
- React.js
- Axios
- CSS
- Vite

### Backend
- Node.js
- Express.js
- JSON Web Token (JWT)
- bcryptjs
- CORS
- dotenv

## 📁 Project Structure

```text
jwt-student-app/
│
├── backend/
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

## 🔑 Demo Credentials

| Field | Value |
|---|---|
| Username | admin |
| Password | admin123 |

## ⚙️ Running Locally

### 1. Clone the repository

```bash
git clone https://github.com/Vishal2342/jwt-student-app.git
cd jwt-student-app
```

### 2. Start the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory:

```env
PORT=5000
JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=1h
```

Start the backend:

```bash
npm start
```

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local development URL displayed by Vite.

For local development, configure the frontend API URL to use:

```js
const API = "http://localhost:5000/api";
```

## 🚀 Deployment

The application is deployed using Render:

- Backend hosted as a Render Web Service.
- Frontend hosted as a Render Static Site.
- Both services are connected to this GitHub repository.

## 🔒 Security Note

This is an educational demonstration project. It uses in-memory storage for users and student records. Data is not persisted across backend restarts.

For production use, integrate a persistent database and implement additional security measures.


## ☁️ Hosting & Deployment

This project is hosted on [Render](https://render.com/).

- **Live Application:** https://jwt-student-app-1.onrender.com
- **Backend Service:** https://jwt-student-app-804d.onrender.com
- **Hosting Platform:** [Render Dashboard](https://dashboard.render.com/)
- **Frontend (Vercel):** https://jwt-student-app-phi.vercel.app

---

**Developed as a Full-Stack Web Development Project.**
