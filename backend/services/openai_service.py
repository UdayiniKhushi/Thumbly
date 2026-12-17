# import base64
# from openai import  AsyncopenAI

# from config import OPENAI_API_KEY
# client = AsyncopenAI(api_key=OPENAI_API_KEY)

# async def generate_thumbnail(prompt: str, style_prompt: str, headshot_url:
# str) -> bytes:
#         """Use the Responses API with gpt-image-2 as a built-in image_generation tool.
#         Pass the headshot URL directly as an input_image.
#         Returns raw PNG bytes."""

#         full_prompt = (
#             f"{style_prompt}\n\n"
#             f"User request: {prompt}\n\n"
#             "IMPORTANT: The generated thumbnail MUST prominently feature the person"
#             "shown in the provided reference headshot photo. Keep their likeness accurate.")
        
#         response = await client.responses.create(
#             model="gpt-40",
#             input=[
#                 {
#                     "role": "user",
#                     "content": [
#                     {"type": "input_image", "url": headshot_url},
#                     {"type": "text", "text": full_prompt}]
#                     }
#             ],    
#             tools=[
#                 {
#                     "type": "image_generation",
#                     "model": "gpt-image-2",
#                     "size": "1536x768",
#                     "quality":"high",
#                     "output_format":"png",
#                 },
#             ],
#     )
#         for item in response.output:
#          if item.type == "image_generation_call" and item.result:
#           return base64.b64decode(item.result)
#         raise RuntimeError("No image generation result found in the response")            
    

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


async def generate_thumbnail(
    prompt: str,
    style_prompt: str,
    headshot_url: str
) -> bytes:

    if not CLOUDFLARE_ACCOUNT_ID or not CLOUDFLARE_API_TOKEN:
        raise RuntimeError("Cloudflare credentials are missing.")

    # Download the reference image.
    async with httpx.AsyncClient(timeout=60.0) as client:
        image_response = await client.get(headshot_url)
        image_response.raise_for_status()

        # Resize reference image to below 512 x 512.
        image = Image.open(io.BytesIO(image_response.content)).convert("RGB")
        image.thumbnail((511, 511))

        image_buffer = io.BytesIO()
        image.save(image_buffer, format="JPEG", quality=90)
        image_bytes = image_buffer.getvalue()

        # Combine user's prompt and selected style.
        full_prompt = (
            f"{style_prompt}\n\n"
            f"User request: {prompt}\n\n"
            "Create a professional YouTube thumbnail. "
            "Use the person in the reference image as the main subject. "
            "Preserve their recognizable facial identity and appearance."
        )

        url = (
            "https://api.cloudflare.com/client/v4/accounts/"
            f"{CLOUDFLARE_ACCOUNT_ID}/ai/run/{CLOUDFLARE_MODEL}"
        )

        # Send prompt and reference image to Cloudflare.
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

        if response.status_code != 200:
            raise RuntimeError(
                f"Cloudflare API error ({response.status_code}): "
                f"{response.text[:1000]}"
            )

        result = response.json()

        if not result.get("success"):
            raise RuntimeError(
                f"Cloudflare generation failed: {result.get('errors')}"
            )

        generated_image = result.get("result", {}).get("image")

        if not generated_image:
            raise RuntimeError("Cloudflare returned no generated image.")

        return base64.b64decode(generated_image)
                 