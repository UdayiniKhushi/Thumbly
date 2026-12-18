
import logging

import httpx

from config import (
    CLOUDFLARE_ACCOUNT_ID,
    CLOUDFLARE_API_TOKEN,
    CLOUDFLARE_TEXT_MODEL,
)

logger = logging.getLogger(__name__)


def enhance_prompt_locally(
    prompt: str,
    format_name: str,
    format_size: str,
) -> str:
    """
    Rule-based fallback used when the Cloudflare AI service
    is unavailable or its free quota has been exhausted.
    """

    return f"""Create a professional {format_name} thumbnail
with a canvas size of {format_size}.

MAIN CONCEPT:
{prompt.strip()}

VISUAL COMPOSITION:
- Make the main subject the clear focal point.
- Use a strong, balanced composition that communicates
  the idea immediately.
- Keep the most important visual elements prominent.
- Use a clean background that supports the main subject
  without unnecessary distractions.

LIGHTING AND COLOURS:
- Use suitable lighting to create depth and visual interest.
- Choose a cohesive colour palette that complements
  the subject and mood.
- Maintain strong contrast between the focal subject
  and the background.

THUMBNAIL DESIGN:
- Create a visually engaging design suitable for
  {format_name}.
- Maintain clear visual hierarchy and good spacing.
- Ensure important elements remain visible at smaller sizes.
- Avoid clutter and unrelated objects.
- Preserve the original concept and intended meaning.

FINAL REQUIREMENT:
Create a polished, attention-grabbing thumbnail that
communicates the original idea clearly.
Do not introduce unrelated subjects or change the
intended concept."""


async def enhance_prompt(
    prompt: str,
    format_name: str,
    format_size: str,
) -> str:

    # Use the local fallback if credentials are unavailable.
    if not CLOUDFLARE_ACCOUNT_ID or not CLOUDFLARE_API_TOKEN:
        logger.warning(
            "Cloudflare credentials missing. Using local prompt enhancement."
        )
        return enhance_prompt_locally(
            prompt,
            format_name,
            format_size,
        )

    url = (
        f"https://api.cloudflare.com/client/v4/accounts/"
        f"{CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions"
    )

    headers = {
        "Authorization": f"Bearer {CLOUDFLARE_API_TOKEN}",
        "Content-Type": "application/json",
    }

    payload = {
        "model": CLOUDFLARE_TEXT_MODEL,
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are an expert thumbnail creative director and "
                    "AI image-prompt engineer. Improve the user's idea into "
                    "a detailed, visually compelling image-generation prompt. "
                    "Preserve the original intent. Describe the subject, "
                    "composition, background, lighting, colours and visual "
                    "hierarchy. Use clear, natural and straightforward language. "
                    "Avoid unnecessarily elaborate descriptions, excessive "
                    "technical rendering terminology, ambiguous expressions, "
                    "and unsupported quality claims. Keep the prompt suitable "
                    "for general-audience image generation. Do not add unrelated "
                    "objects or change the user's intended subject. "
                    "Return only the improved prompt."
                ),
            },
            {
                "role": "user",
                "content": (
                    f"Platform: {format_name}\n"
                    f"Canvas size: {format_size}\n"
                    f"Original thumbnail idea: {prompt}"
                ),
            },
        ],
        "max_tokens": 500,
        "temperature": 0.7,
        "chat_template_kwargs": {
            "enable_thinking": False,
        },
    }

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                url,
                headers=headers,
                json=payload,
            )

        if response.status_code != 200:
            raise RuntimeError(
                f"Cloudflare returned HTTP {response.status_code}: "
                f"{response.text}"
            )

        data = response.json()

        # Support both Cloudflare response formats.
        result = data.get("result", data)
        choices = result.get("choices", [])

        enhanced = ""

        if choices:
            message = choices[0].get("message", {})
            content = message.get("content")

            if isinstance(content, str):
                enhanced = content.strip()

            elif isinstance(content, list):
                enhanced = " ".join(
                    item.get("text", "")
                    for item in content
                    if isinstance(item, dict)
                    and isinstance(item.get("text"), str)
                ).strip()

        # Support older Cloudflare response format.
        if not enhanced:
            fallback_response = result.get("response", "")
            if isinstance(fallback_response, str):
                enhanced = fallback_response.strip()

        if not enhanced:
            raise RuntimeError(
                "Cloudflare returned an empty enhanced prompt."
            )

        logger.info("Prompt successfully enhanced using Cloudflare AI.")
        return enhanced

    except Exception as error:
        logger.warning(
            "Cloudflare prompt enhancement failed. "
            "Using local fallback instead. Reason: %s",
            error,
        )

        return enhance_prompt_locally(
            prompt,
            format_name,
            format_size,
        )
