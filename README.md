# Thumbly: AI-Powered Thumbnail Generator

**Make every first impression count.**

Thumbly is a full-stack AI-powered thumbnail generator that helps creators turn ideas into visually engaging thumbnails. Users describe their concept in a prompt, choose an output format, optionally upload a reference headshot, and get multiple thumbnail styles generated through an asynchronous AI workflow with live progress updates.

## 🚀 Live Demo

Try Thumbly: https://thumblythumbnail.vercel.app/ · [Source Code](https://github.com/UdayiniKhushi/Thumbly)

**Demo access:** Test credentials are available on request. Feel free to contact me through [LinkedIn](https://linkedin.com/in/khushi-jindal) for access.

> The backend is hosted on Render. If it has been idle, the first request may take a short while to wake up.

## Features

- **AI Thumbnail Generation:** Generate thumbnails from custom text prompts.
- **Multiple Styles per Job:** Generate 1 to 3 thumbnail styles in a single job.
- **Multiple Formats:** Create thumbnails for YouTube (16:9), Reels (9:16), and square formats (1:1).
- **Reference Images & Headshots:** Upload an image or paste an image URL to guide thumbnail generation.
- **Prompt Studio:** Improve prompts with Quick Enhance, or build a detailed prompt step by step with Guided Enhancement.
- **Exact Text on Thumbnails:** Headline text is added separately to ensure correct spelling.
- **Live Generation Progress:** Track generation jobs with asynchronous processing and Server-Sent Events (SSE).
- **Download Options:** Download generated thumbnails in PNG or JPG format.
- **Authentication:** JWT-based login with protected API routes.

## Screenshots

### Workspace

Upload a reference image or headshot, describe the thumbnail you want, add optional exact text, and generate from a single interface.

![Thumbly workspace](docs/screenshots/workspace.png)

### Generate and Download

Preview the generated thumbnail and download it as PNG or JPG.

![Prompt and generated thumbnail](docs/screenshots/prompt-input.png)

### Generated Thumbnail Examples

Examples generated with Thumbly from different prompts.

| AI & Technology | Coding & Development |
|---|---|
| ![The AI Revolution thumbnail](docs/screenshots/ai-revolution.png) | ![Become a Developer thumbnail](docs/screenshots/Become_developer.jpg) |

### Prompt Studio

Turn a simple idea into a detailed, structured thumbnail prompt with AI-assisted enhancement.

![Prompt Studio with Quick Enhance](docs/screenshots/enhanced_input.png)

**Original prompt:**

> Design a professional creator thumbnail about becoming a software developer. Show a modern laptop displaying colourful code, a clean developer workspace and a confident young developer. Use a sophisticated dark navy background with cyan highlights. Make the composition modern and uncluttered.

**Enhanced prompt:**

> A professional YouTube thumbnail featuring a confident young software developer sitting at a clean, modern desk. The developer looks toward the camera with a friendly, confident expression. Use the given image as the developer's face. In the foreground, a sleek laptop displays vibrant, colourful lines of programming code on a dark screen. The workspace is minimalist and organised, featuring subtle tech accessories. The background is a sophisticated deep navy blue with soft cyan light accents and a slight bokeh effect to create depth. The composition is uncluttered with a clear visual hierarchy, leaving ample negative space on one side for the large, bold text headline "BECOME A DEVELOPER". The lighting is cinematic and polished, emphasising a high-tech, professional atmosphere.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Python, FastAPI |
| Database / ORM | PostgreSQL, SQLModel |
| AI Integration | Cloudflare Workers AI |
| Image Storage | ImageKit |
| Authentication | JWT |
| Deployment | Vercel, Render, Neon |

## Architecture

```mermaid
flowchart TD
    U[User] --> F[React + Vite Frontend<br/>Vercel]
    F -->|REST API| B[FastAPI Backend<br/>Render]
    B --> D[(PostgreSQL<br/>Neon)]
    B --> C[Cloudflare Workers AI]
    B --> I[ImageKit<br/>Image Storage]
    B -. SSE progress stream .-> F
```

## Application Workflow

1. The user logs in and opens the workspace.
2. The user enters a prompt (optionally enhanced in Prompt Studio) and selects an output format.
3. An optional reference headshot is uploaded and stored through ImageKit.
4. The frontend sends a job request to the FastAPI backend (`POST /api/jobs`).
5. The backend saves the job and one thumbnail record per style, then starts generation in the background with Cloudflare Workers AI.
6. The frontend opens an SSE stream (`GET /api/jobs/{job_id}/stream`) and receives an event each time a thumbnail is ready or fails.
7. Generated images are stored through ImageKit.
8. The user previews and downloads the thumbnails as PNG or JPG.

## API Reference

All routes are prefixed with `/api`.

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/login` | No | Log in with email and password, returns a JWT access token |
| POST | `/api/upload-headshot` | JWT | Upload a reference headshot to ImageKit |
| POST | `/api/enhance-prompt` | JWT | Improve a prompt with AI (max 3000 characters) |
| POST | `/api/jobs` | JWT | Create a generation job (1 to 3 thumbnails) and start it in the background |
| GET | `/api/jobs/{job_id}` | JWT | Get a job and the status of its thumbnails |
| GET | `/api/jobs/{job_id}/stream` | No | Stream live job progress using Server-Sent Events |

### SSE Events

| Event | Sent when |
|---|---|
| `thumbnail_ready` | A thumbnail has been generated and uploaded |
| `thumbnail_failed` | A thumbnail failed to generate |
| `job_completed` | Every thumbnail in the job has finished |
| `error` | The job could not be found |

## Project Structure

```text
Thumbly/
├── backend/
│   ├── assets/
│   │   └── Anton-Regular.ttf
│   ├── services/
│   │   ├── __init__.py
│   │   ├── ai_service.py
│   │   ├── generator.py
│   │   ├── imagekit_service.py
│   │   ├── prompt_service.py
│   │   └── thumbnail_text.py
│   ├── .env.example
│   ├── auth.py
│   ├── config.py
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   ├── requirements.txt
│   └── routes.py
│
├── docs/
│   └── screenshots/
│       ├── workspace.png
│       ├── prompt-input.png
│       ├── ai-revolution.png
│       ├── become-developer.jpg
│       └── enhanced-input.png
│
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   └── icons.svg
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── lib/
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── PromptStudio.jsx
│   │   │   └── Workspace.jsx
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.production
│   ├── components.json
│   ├── index.html
│   ├── jsconfig.json
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.11 or later
- Node.js and npm
- A Cloudflare account with Workers AI access
- An ImageKit account
- A PostgreSQL database (Neon can be used for production)

### 1. Clone the repository

```bash
git clone https://github.com/UdayiniKhushi/Thumbly.git
cd Thumbly
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

**macOS / Linux**
```bash
source venv/bin/activate
```

**Windows**
```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Copy `.env.example` to `.env` inside the `backend` directory and fill in your values:

```env
DATABASE_URL=your_database_url
JWT_SECRET_KEY=your_secret_key

DEMO_EMAIL=your_demo_email
DEMO_PASSWORD=your_demo_password

CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_API_TOKEN=your_cloudflare_api_token
CLOUDFLARE_MODEL=@cf/black-forest-labs/flux-2-klein-4b
CLOUDFLARE_TEXT_MODEL=@cf/google/gemma-4-26b-a4b-it

IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
IMAGEKIT_URL_ENDPOINT=your_imagekit_url_endpoint

FRONTEND_URL=http://localhost:5173
```

Start the backend:

```bash
python -m uvicorn main:app --reload
```

The backend will be available at `http://localhost:8000`. FastAPI's interactive API docs are available at `http://localhost:8000/docs`.

### 3. Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` directory:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

## Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** Neon PostgreSQL
- **AI Inference:** Cloudflare Workers AI
- **Image Storage:** ImageKit

Configure the required environment variables in the respective deployment dashboards. Never commit `.env` files, API tokens, database credentials, or JWT secrets to the repository.

## Key Engineering Concepts

- RESTful API design using FastAPI.
- Asynchronous Python workflows: jobs run in the background while the API responds immediately.
- Server-Sent Events for real-time job progress updates.
- JWT-based authentication with protected routes.
- Relational database persistence using SQLModel.
- Integration with external AI and image-storage services.
- Environment-based configuration and deployment.

## Security Notes

- API routes (except login and the SSE stream) require a valid JWT.
- Prompt length is validated on the prompt enhancement endpoint.
- Secrets (API tokens, database URL, JWT secret) are loaded from environment variables and are never committed.

## Challenges

- **Long-running AI jobs:** Image generation takes too long for a single request, so `POST /api/jobs` returns a job ID immediately and generation continues in the background while the client follows progress.
- **Live progress without polling from the client:** The backend checks job state and pushes `thumbnail_ready`, `thumbnail_failed` and `job_completed` events over SSE as each thumbnail finishes.

## Known Limitations & Next Steps

- Reference-image adherence depends on the underlying model; exploring prompt and model tuning to improve it.
- The SSE stream is identified by job ID and does not use an Authorization header (browser `EventSource` limitation). Planning to move to a token-based approach.
- Jobs are not yet tied to the user who created them; adding per-user ownership checks.
- Add more customization options for text, typography, and layouts.
- Improve error handling and generation retry workflows.
- Add generation history and saved projects

---

**Built by Khushi Jindal**

[GitHub](https://github.com/UdayiniKhushi) · [LinkedIn](https://linkedin.com/in/khushi-jindal)
