# TaskPlanet Social — Mini Social Post Application

A full-stack Mini Social Post web application built with **React.js (Vite + Material UI)**, **Node.js + Express**, and **MongoDB**, inspired by the Social Page of the TaskPlanet app.

## Live Deployment

- **Frontend (Vercel):** https://social-media-plat-two.vercel.app
- **Backend API (Render):** https://socialmediaplat-5.onrender.com

## Features

- **Account Creation & Auth**: Simple Sign Up and Login with `username`, `email`, and `password` (JWT authentication + bcryptjs password hashing).
- **Create Post**: Users can publish **text**, **image** (file upload or image URL), or **both** (neither field is mandatory on its own, at least one is required).
- **Public Feed**: Displays all posts from all users with `@username`, post text/image, total likes, and total comments.
- **Instant Likes & Comments**: Users can like/unlike and comment on any post with instant UI updates. Usernames of everyone who liked or commented are stored and viewable.
- **Strictly Two MongoDB Collections**:
  1. `users` — stores user accounts (`username`, `email`, `password`).
  2. `posts` — stores posts (`author`, `text`, `imageUrl`, embedded `likes` with usernames, embedded `comments` with usernames).

## Project Structure

```
Mini Social Media/
├── backend/          # Node.js + Express + Mongoose API
│   ├── config/db.js
│   ├── middleware/auth.js
│   ├── models/
│   │   ├── User.js   # 'users' collection
│   │   └── Post.js   # 'posts' collection
│   ├── routes/
│   │   ├── auth.js
│   │   └── posts.js
│   ├── server.js
│   └── .env.example
└── frontend/         # React.js + Vite + Material UI (no TailwindCSS)
    ├── src/
    │   ├─ components/
    │   │   ├── AuthDialog.jsx
    │   │   ├── CreatePostCard.jsx
    │   │   └── PostCard.jsx
    │   ├── api.js
    │   ├── App.jsx
    │   ├── theme.js
    │   └── main.jsx
    └── .env.example
```

## Local Setup

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Update MONGO_URI and JWT_SECRET in .env
npm run dev
```
The backend runs on `http://localhost:5000`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
The frontend runs on `http://localhost:5173` and proxies `/api` to `http://localhost:5000`.

## Deployment Guide

1. **Database (MongoDB Atlas)**:
   - Create a free cluster on MongoDB Atlas and copy your connection string (`MONGO_URI`).
2. **Backend (Render)**:
   - Create a new Web Service pointing to the `backend` root directory.
   - Build command: `npm install`
   - Start command: `npm start`
   - Environment variables: `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your Vercel/Netlify URL).
3. **Frontend (Vercel / Netlify)**:
   - Deploy the `frontend` root directory (`npm run build`, output `dist`).
   - Environment variable: `VITE_API_URL=https://<your-render-backend>.onrender.com/api`.
