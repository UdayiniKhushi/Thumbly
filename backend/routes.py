import asyncio
import os
import logging
import json

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlmodel import Session, select

from database import get_session
from models import Job, Thumbnail, User

from auth import (
    authenticate_user,
    create_access_token,
    get_current_user,
)

from services.generator import process_job, STYLE_ORDER
from services.imagekit_service import upload_file, get_variants
from services.prompt_service import enhance_prompt

logger = logging.getLogger(__name__)
class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    email: str 

router=APIRouter(prefix="/api")
@router.post("/auth/login", response_model=LoginResponse)
def login(
    request: LoginRequest,
    session: Session = Depends(get_session),
):
    user = authenticate_user(
        session,
        request.email.strip(),
        request.password,
    )

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password.",
        )

    token = create_access_token(user.id)

    return LoginResponse(
        access_token=token,
        email=user.email,
    )

# request response schemas
class CreateJobRequest(BaseModel):
    prompt: str
    num_thumbnails: int
    headshot_url:str
    thumbnail_text: str = ""

class CreateJobResponse(BaseModel):
    job_id: str

class ThumbnailResponse(BaseModel):
    id: str
    style_name: str
    status: str
    imagekit_url: str | None = None
    error_message: str | None = None
    variants: dict | None = None

class JobResponse (BaseModel):
    id: str
    prompt:str
    num_thumbnails: int
    headshot_url: str
    status:str
    thumbnails: list [ThumbnailResponse]
class EnhancePromptRequest(BaseModel):
    prompt: str
    format_name: str = "YouTube"
    format_size: str = "1280x720"


class EnhancePromptResponse(BaseModel):
    enhanced_prompt: str    


@router.post("/upload-headshot")
async def upload_headshot(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    contents = await file.read()
    url = upload_file(
        file_bytes=contents,
        file_name=file.filename or "headshot.jpg",
        folder="/headshots",
        content_type=file.content_type or "image/png",
        )

    return {"url": url}  
@router.post(
    "/enhance-prompt",
    response_model=EnhancePromptResponse,
)

async def enhance_prompt_route(
    request: EnhancePromptRequest,
    current_user: User = Depends(get_current_user),
):

    prompt = request.prompt.strip()

    if not prompt:
        raise HTTPException(
            status_code=400,
            detail="Please enter a prompt first.",
        )

    if len(prompt) > 3000:
        raise HTTPException(
            status_code=400,
            detail="Prompt is too long. Maximum 3000 characters.",
        )

    try:
        enhanced = await enhance_prompt(
            prompt=prompt,
            format_name=request.format_name,
            format_size=request.format_size,
        )

        return EnhancePromptResponse(
            enhanced_prompt=enhanced
        )

    except Exception as e:
        logger.exception("Prompt enhancement failed")

        raise HTTPException(
            status_code=502,
            detail="AI prompt enhancement failed. Please try again.",
        ) from e
      
@router.post("/jobs", response_model=CreateJobResponse)
async def create_job(request: CreateJobRequest, session: Session = Depends (get_session),current_user: User = Depends(get_current_user),):
     if request.num_thumbnails < 1 or request.num_thumbnails > 3:
       raise HTTPException(status_code=400, detail="num_thumbnails must be between 1 and 3")
     job = Job(

        prompt=request.prompt,
        num_thumbnails=request.num_thumbnails,
        headshot_url=request.headshot_url,)
     session.add(job)
     styles = STYLE_ORDER[:request.num_thumbnails]
     for style in styles:
       thumb = Thumbnail(job_id=job.id, style_name=style)
       session.add(thumb)
     session.commit()

     # Fire and forget style generation
     asyncio.create_task(
        process_job(job.id, request.thumbnail_text)
    )
     return CreateJobResponse(job_id=job.id)
@router.get("/jobs/{job_id}", response_model=JobResponse)
def get_job(job_id: str, session: Session = Depends (get_session),current_user: User = Depends(get_current_user),):
    job = session.get(Job, job_id)
    if not job:
     raise HTTPException(status_code=404, detail="Job not found")
    thumbnails = session.exec(select(Thumbnail).where (Thumbnail.job_id ==
    job_id)).all()

    thumb_response = []
    for t in thumbnails:
     variants = get_variants(t.imagekit_url) if t.imagekit_url else None
     thumb_response.append(
        ThumbnailResponse(
            id=t.id,
            style_name=t.style_name,
            status=t.status,
            imagekit_url=t.imagekit_url,
            error_message=t.error_message,
            variants=variants,
        ),
    )
    return JobResponse(
        id=job.id,
        prompt=job.prompt,
        num_thumbnails=job.num_thumbnails,
        headshot_url=job.headshot_url,
        status=job.status,
        thumbnails=thumb_response,
        ) 
@router.get("/jobs/{job_id}/stream")
async def steam_job(job_id: str):

    async def event_generator():
        from database import engine

        sent_thumbnails = set()

        while True:
            with Session(engine) as session:
                job = session.get(Job, job_id)

                if not job:
                    error_data = json.dumps({"error": "Job not found"})
                    yield f"event: error\ndata: {error_data}\n\n"
                    return

                thumbnails = session.exec(
                    select(Thumbnail).where(
                        Thumbnail.job_id == job_id
                    )
                ).all()

                job_status = job.status

            for t in thumbnails:
                if t.id in sent_thumbnails:
                    continue

                if t.status == "uploaded":
                    variants = get_variants(t.imagekit_url)

                    data = json.dumps({
                        "thumbnail_id": t.id,
                        "style_name": t.style_name,
                        "imagekit_url": t.imagekit_url,
                        "variants": variants,
                    })

                    yield f"event: thumbnail_ready\ndata: {data}\n\n"
                    sent_thumbnails.add(t.id)

                elif t.status == "failed":
                    data = json.dumps({
                        "thumbnail_id": t.id,
                        "style_name": t.style_name,
                        "error": t.error_message,
                    })

                    yield f"event: thumbnail_failed\ndata: {data}\n\n"
                    sent_thumbnails.add(t.id)

            all_done = all(
                t.status in ("uploaded", "failed")
                for t in thumbnails
            )

            if all_done and len(sent_thumbnails) == len(thumbnails):
                data = json.dumps({
                    "job_id": job_id,
                    "status": job_status,
                })

                yield f"event: job_completed\ndata: {data}\n\n"
                return

            await asyncio.sleep(1.5)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
