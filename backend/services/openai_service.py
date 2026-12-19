
import base64
import io
import logging

import httpx
from PIL import Image

from config import (
    CLOUDFLARE_ACCOUNT_ID,
    CLOUDFLARE_API_TOKEN,
    CLOUDFLARE_MODEL,
)

logger = logging.getLogger(__name__)


class CloudflareQuotaError(RuntimeError):
    """Raised when Cloudflare's free AI allocation is exhausted."""


async def generate_thumbnail(
    prompt: str,
    style_prompt: str,
    headshot_url: str,
) -> bytes:

    if not CLOUDFLARE_ACCOUNT_ID or not CLOUDFLARE_API_TOKEN:
        raise RuntimeError("Cloudflare credentials are missing.")

    url = (
        "https://api.cloudflare.com/client/v4/accounts/"
        f"{CLOUDFLARE_ACCOUNT_ID}/ai/run/{CLOUDFLARE_MODEL}"
    )

    full_prompt = (
        f"{prompt}\n\n"
        f"Visual style: {style_prompt}\n\n"
        "Use the provided reference image as visual guidance "
        "where relevant. Create a clear, balanced composition. "
        "Do not include text, letters, logos, or watermarks."
    )

    async with httpx.AsyncClient(timeout=90.0) as client:

        # Download and prepare the reference image.
        image_response = await client.get(headshot_url)
        image_response.raise_for_status()

        image = Image.open(
            io.BytesIO(image_response.content)
        ).convert("RGB")

        image.thumbnail((511, 511))

        image_buffer = io.BytesIO()
        image.save(image_buffer, format="JPEG", quality=90)
        image_bytes = image_buffer.getvalue()

        # Request image generation from Cloudflare.
        response = await client.post(
            url,
            headers={
                "Authorization": f"Bearer {CLOUDFLARE_API_TOKEN}",
            },
            data={
                "prompt": full_prompt,
                "width": "1280",
                "height": "720",
            },
            files={
                "input_image_0": (
                    "reference.jpg",
                    image_bytes,
                    "image/jpeg",
                )
            },
        )

    # Detect quota exhaustion before handling other API errors.
    response_text = response.text

    if "4006" in response_text or "daily free allocation" in response_text.lower():
        raise CloudflareQuotaError(
            "Cloudflare's daily free AI allocation has been exhausted. "
            "Please try again after the daily quota resets."
        )

    if response.status_code == 429:
        raise RuntimeError(
            "Cloudflare rate limit reached. Please try again later."
        )

    response_text = response.text

    logger.error(
        "Cloudflare image API response: status=%s body=%s",
        response.status_code,
        response_text[:1500],
    )

    if response.status_code != 200:
        raise RuntimeError(
            f"Cloudflare API error ({response.status_code}): "
            f"{response_text[:1000]}"
        )

    try:
        result = response.json()
    except ValueError as exc:
        raise RuntimeError(
            "Cloudflare returned an invalid response."
        ) from exc

    if not result.get("success"):
        raise RuntimeError(
            f"Cloudflare generation failed: {result.get('errors')}"
        )

    generated_image = result.get("result", {}).get("image")

    if not generated_image:
        raise RuntimeError(
            "Cloudflare returned no generated image."
        )

    try:
        image_bytes = base64.b64decode(
            generated_image,
            validate=True,
        )
    except Exception as exc:
        raise RuntimeError(
            "Cloudflare returned invalid image data."
        ) from exc

    if not image_bytes:
        raise RuntimeError("Generated image is empty.")

    return image_bytes
