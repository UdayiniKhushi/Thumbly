
# Thumbly

**Make every first impression count.**

Thumbly is an AI-powered YouTube thumbnail generator that helps creators turn ideas into eye-catching thumbnails.

## Features

- AI-powered thumbnail generation
- Upload a headshot for personalized thumbnails
- Multiple thumbnail styles
- AI prompt enhancement
- Guided prompt enhancement
- Download generated thumbnails
- User authentication and demo login
- Thumbnail text customization

## Tech Stack

**Frontend**
- React
- Vite
- Tailwind CSS

**Backend**
- Python
- FastAPI
- SQLModel
- SQLite / PostgreSQL

**AI and Storage**
- Cloudflare Workers AI
- ImageKit

## Project Structure

```text
Thumbly/
├── backend/
│   ├── assets/
│   ├── services/
│   ├── auth.py
│   ├── config.py
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   ├── routes.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   └── src/
│
├── .gitignore
└── README.md
```

## Run Locally

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Thumbly
```

### 2. Backend setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Create a `.env` file using `.env.example` as a reference and add your own API credentials.

Start the backend:

```bash
uvicorn main:app --reload
```

Backend documentation:

`http://127.0.0.1:8000/docs`

### 3. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open:

`http://localhost:5173`

## Environment Variables

Configure the backend environment variables in `backend/.env`.

For production, configure the frontend API URL using:

`VITE_API_BASE_URL`

Never commit API keys, database credentials, or secret tokens.

## Demo Account

A demo account can be configured using `DEMO_EMAIL` and `DEMO_PASSWORD`.

## Important

AI generation depends on the availability and usage limits of the configured Cloudflare Workers AI account.

## Future Improvements

- Improved reference-image consistency
- More thumbnail styles
- Enhanced generation controls
- Production-grade user management

---

Built with React, FastAPI and AI.


