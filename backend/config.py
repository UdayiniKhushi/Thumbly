import os
from dotenv import load_dotenv

load_dotenv()

IMAGEKIT_PRIVATE_KEY = os.getenv("IMAGEKIT_PRIVATE_KEY", "")
IMAGEKIT_PUBLIC_KEY = os.getenv("IMAGEKIT_PUBLIC_KEY", "")
IMAGEKIT_URL_ENDPOINT = os.getenv("IMAGEKIT_URL_ENDPOINT", "")

CLOUDFLARE_ACCOUNT_ID = os.getenv("CLOUDFLARE_ACCOUNT_ID", "")
CLOUDFLARE_API_TOKEN = os.getenv("CLOUDFLARE_API_TOKEN", "")

CLOUDFLARE_MODEL = os.getenv(
    "CLOUDFLARE_MODEL",
    "@cf/black-forest-labs/flux-2-klein-4b"
)

CLOUDFLARE_TEXT_MODEL = os.getenv(
    "CLOUDFLARE_TEXT_MODEL",
    "@cf/google/gemma-4-26b-a4b-it"
)

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./thumbnailbuilder.db")

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "")

DEMO_EMAIL = os.getenv("DEMO_EMAIL", "demo@thumbly.app")
DEMO_PASSWORD = os.getenv("DEMO_PASSWORD", "ThumblyDemo@2026")

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")
