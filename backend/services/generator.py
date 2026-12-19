
import logging

from sqlmodel import Session, select

from database import engine
from models import Job, Thumbnail

from backend.services.ai_service import (
    generate_thumbnail,
    CloudflareQuotaError,
)
from services.imagekit_service import upload_file
from services.thumbnail_text import add_thumbnail_text


logger = logging.getLogger(__name__)


STYLES = {
    "bold_dramatic": (
        "Use a bold, dramatic visual style with high contrast, "
        "cinematic lighting, rich shadows, and a powerful composition. "
        "Make the main subject visually prominent."
    ),

    "clean_minimal": (
        "Use a clean, minimal visual style with bright lighting, "
        "a simple background, balanced composition, and plenty "
        "of whitespace. Keep the main subject clear and prominent."
    ),

    "vibrant_energetic": (
        "Use a vibrant, energetic visual style with colorful accents, "
        "dynamic composition, strong contrast, and an eye-catching "
        "background. Make the main subject stand out."
    ),
}
STYLE_ORDER = [
    "bold_dramatic",
    "clean_minimal",
    "vibrant_energetic",
]


async def generate_single_thumbnail(
    thumbnail_id: str,
    prompt: str,
    headshot_url: str,
    thumbnail_text: str = "",
):
    try:
        # Retrieve thumbnail details and mark it as generating.
        with Session(engine) as session:
            thumb = session.get(Thumbnail, thumbnail_id)

            if not thumb:
                logger.error(
                    "Thumbnail %s not found.", thumbnail_id
                )
                return

            style_name = thumb.style_name
            job_id = thumb.job_id

            if style_name not in STYLES:
                raise ValueError(
                    f"Unknown thumbnail style: {style_name}"
                )

            thumb.status = "generating"
            thumb.error_message = None

            session.add(thumb)
            session.commit()

        style_prompt = STYLES[style_name]

        # Generate the image.
        image_bytes = await generate_thumbnail(
            prompt,
            style_prompt,
            headshot_url,
        )

        # Add the exact user-provided text after generation.
        if thumbnail_text and thumbnail_text.strip():
            image_bytes = add_thumbnail_text(
                image_bytes,
                thumbnail_text,
            )

        # Upload generated image to ImageKit.
        image_url = upload_file(
            file_bytes=image_bytes,
            file_name=f"{thumbnail_id}.png",
            folder=f"thumbnails/{job_id}/",
        )

        # Save the image URL and mark the thumbnail as uploaded.
        with Session(engine) as session:
            thumb = session.get(Thumbnail, thumbnail_id)

            if not thumb:
                logger.error(
                    "Thumbnail %s disappeared before saving.",
                    thumbnail_id,
                )
                return

            thumb.imagekit_url = image_url
            thumb.status = "uploaded"
            thumb.error_message = None

            session.add(thumb)
            session.commit()

        logger.info(
            "Thumbnail %s generated and uploaded successfully.",
            thumbnail_id,
        )

    except CloudflareQuotaError as exc:
        logger.warning(
            "Thumbnail %s could not be generated: %s",
            thumbnail_id,
            exc,
        )

        with Session(engine) as session:
            thumb = session.get(Thumbnail, thumbnail_id)

            if thumb:
                thumb.status = "failed"
                thumb.error_message = str(exc)[:500]
                session.add(thumb)
                session.commit()

    except Exception as exc:
        logger.exception(
            "Error generating thumbnail %s",
            thumbnail_id,
        )

        with Session(engine) as session:
            thumb = session.get(Thumbnail, thumbnail_id)

            if thumb:
                thumb.status = "failed"
                thumb.error_message = str(exc)[:500]
                session.add(thumb)
                session.commit()


async def process_job(
    job_id: str,
    thumbnail_text: str = "",
):
    # Mark the job as processing and collect its details.
    with Session(engine) as session:
        job = session.get(Job, job_id)

        if not job:
            logger.error("Job %s not found.", job_id)
            return

        job.status = "processing"

        prompt = job.prompt
        headshot_url = job.headshot_url

        session.add(job)
        session.commit()

        thumbnails = session.exec(
            select(Thumbnail).where(
                Thumbnail.job_id == job_id
            )
        ).all()

        thumbnail_ids = [
            thumb.id for thumb in thumbnails
        ]

    # Generate variations sequentially to avoid sending
    # multiple image-generation requests simultaneously.
    for thumbnail_id in thumbnail_ids:
        await generate_single_thumbnail(
            thumbnail_id,
            prompt,
            headshot_url,
            thumbnail_text,
        )

    # Check final thumbnail statuses and update the job.
    with Session(engine) as session:
        thumbnails = session.exec(
            select(Thumbnail).where(
                Thumbnail.job_id == job_id
            )
        ).all()

        job = session.get(Job, job_id)

        if job:
            all_failed = (
                not thumbnails
                or all(
                    thumb.status == "failed"
                    for thumb in thumbnails
                )
            )

            job.status = (
                "failed" if all_failed else "completed"
            )

            session.add(job)
            session.commit()

    logger.info("Job %s finished.", job_id)
