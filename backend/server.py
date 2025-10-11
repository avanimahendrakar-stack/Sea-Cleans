from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import asyncio
import io

# External AI SDKs
from google import genai
from google.genai import types
from PIL import Image
import cv2
import base64

ROOT_DIR = Path(__file__).parent

# Load environment variables from .env file
load_dotenv()

# Get API keys from environment variables
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
os.environ["MONGO_URL"] = "mongodb://localhost:27017"
os.environ["DB_NAME"] = "test_database"
os.environ["CORS_ORIGINS"] = "*"

print("Starting SeaClean Vision API with embedded API keys...")

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI(title="SeaClean Vision API", version="0.1.0")

# Create a router with the /api prefix per ingress rules
api_router = APIRouter(prefix="/api")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ----------------------------
# Models
# ----------------------------
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")  # Ignore MongoDB's _id field
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

class Detection(BaseModel):
    label: str
    confidence: float
    box_normalized: List[int]  # [ymin, xmin, ymax, xmax] (0-1000)
    box_absolute: Dict[str, int]  # {ymin, xmin, ymax, xmax}

class ImageDetectResponse(BaseModel):
    image_width: int
    image_height: int
    object_count: int
    detections: List[Detection] = []

class VideoJobCreateResponse(BaseModel):
    job_id: str
    status: str

class VideoJobStatusResponse(BaseModel):
    job_id: str
    status: str
    progress: float = 0.0
    message: Optional[str] = None

class VideoJobResultResponse(BaseModel):
    job_id: str
    status: str
    total_frames_analyzed: int
    frame_analyses: List[Dict[str, Any]]

class SyntheticGenRequest(BaseModel):
    prompt: str
    count: int = 3
    size: str = "1024x1024"
    quality: str = "standard"  # or "hd"

class AutoSourceRequest(BaseModel):
    keywords: str = "marine waste"
    count: int = 6

# ----------------------------
# Helpers: AI Clients
# ----------------------------

def ensure_gemini_client() -> genai.Client:
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail={
            "error": "missing_gemini_api_key",
            "message": "GEMINI_API_KEY not set in environment"
        })
    return genai.Client(api_key=api_key)


def ensure_openai_client():
    from openai import OpenAI
    api_key = os.environ.get("OPENAI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail={
            "error": "missing_openai_api_key",
            "message": "OPENAI_API_KEY not set in environment"
        })
    return OpenAI(api_key=api_key)


async def gemini_detect_objects(image_bytes: bytes, mime_type: str = "image/jpeg", max_objects: int = 25) -> Dict[str, Any]:
    client_gemini = ensure_gemini_client()

    # Open to get dimensions
    image = Image.open(io.BytesIO(image_bytes))
    width, height = image.size

    # Build parts
    image_part = types.Part.from_bytes(data=image_bytes, mime_type=mime_type)

    system_instruction = (
        "You are a precise marine waste detector. Detect both common and marine-specific waste (bottles, bags, cans, straws, tires, fishing nets, lines, buoys, traps, ropes, crates, PPE, etc.). "
        "Return ONLY valid JSON array (no extra text) where each item has: label (string), confidence (0-1 float), box_2d (array [ymin, xmin, ymax, xmax] normalized 0-1000). "
        f"Limit to {max_objects} objects."
    )

    config = types.GenerateContentConfig(
        response_mime_type="application/json",
        temperature=0.1,
        thinking_config=types.ThinkingConfig(thinking_budget=0),
        system_instruction=system_instruction,
    )

    try:
        resp = client_gemini.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                "Detect marine waste with bounding boxes as specified.",
                image_part,
            ],
            config=config,
        )
        # New SDK returns .text for string bodies
        text = getattr(resp, 'text', None)
        if not text and hasattr(resp, 'candidates') and resp.candidates:
            # Fallback: concatenate any text parts
            parts = resp.candidates[0].content.parts
            text = "".join([p.text for p in parts if getattr(p, 'text', None)])
        if not text:
            raise ValueError("Empty response from Gemini")

        import json
        raw = json.loads(text)

        processed = []
        for det in raw:
            box = det.get("box_2d") or []
            if len(box) == 4:
                ymin = int(box[0] / 1000 * height)
                xmin = int(box[1] / 1000 * width)
                ymax = int(box[2] / 1000 * height)
                xmax = int(box[3] / 1000 * width)
                processed.append({
                    "label": det.get("label", "unknown"),
                    "confidence": float(det.get("confidence", 0.0)),
                    "box_normalized": [int(x) for x in box],
                    "box_absolute": {"ymin": ymin, "xmin": xmin, "ymax": ymax, "xmax": xmax},
                })

        return {
            "image_width": width,
            "image_height": height,
            "object_count": len(processed),
            "detections": processed,
        }
    except Exception as e:
        logger.exception("Gemini detection failed")
        return {"error": "gemini_detection_failed", "details": str(e)}


async def analyze_video_frames(video_path: str, fps: float = 1.0, max_frames: int = 60) -> Dict[str, Any]:
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        return {"error": "video_open_failed"}

    video_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)

    interval = max(1, int(video_fps / max(0.1, fps)))
    frame_idx = 0
    picked = 0

    results: List[Dict[str, Any]] = []

    while picked < max_frames and frame_idx <= total:
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
        ok, frame = cap.read()
        if not ok:
            break
        # Encode to JPEG bytes
        ok2, buf = cv2.imencode('.jpg', frame)
        if not ok2:
            frame_idx += interval
            continue
        image_bytes = buf.tobytes()
        det = await gemini_detect_objects(image_bytes, mime_type="image/jpeg")
        results.append({
            "frame_number": frame_idx,
            "analysis": det,
        })
        picked += 1
        frame_idx += interval
        # small delay to avoid RPM bursts
        await asyncio.sleep(0.2)

    cap.release()
    return {
        "total_frames_analyzed": len(results),
        "frame_analyses": results,
    }


# In-memory job tasks (best-effort MVP). Job data persisted in Mongo.
JOB_TASKS: Dict[str, asyncio.Task] = {}

async def process_video_job(job_id: str, video_path: str, fps: float, max_frames: int):
    try:
        await db.video_jobs.update_one({"job_id": job_id}, {"$set": {"status": "processing", "progress": 0.01}})
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            await db.video_jobs.update_one({"job_id": job_id}, {"$set": {"status": "failed", "message": "Unable to open video"}})
            return
        video_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        interval = max(1, int(video_fps / max(0.1, fps)))
        est_iters = min(max_frames, max(1, total // interval))
        cap.release()

        cap2 = cv2.VideoCapture(video_path)
        idx = 0
        analyzed = 0
        results = []
        while analyzed < max_frames:
            cap2.set(cv2.CAP_PROP_POS_FRAMES, idx)
            ok, frame = cap2.read()
            if not ok:
                break
            ok2, buf = cv2.imencode('.jpg', frame)
            if not ok2:
                idx += interval
                continue
            det = await gemini_detect_objects(buf.tobytes(), mime_type="image/jpeg")
            results.append({"frame_number": idx, "analysis": det})
            analyzed += 1
            idx += interval
            prog = min(0.99, analyzed / max(1, est_iters))
            await db.video_jobs.update_one({"job_id": job_id}, {"$set": {"progress": prog}})
            await asyncio.sleep(0.2)
        cap2.release()

        await db.video_jobs.update_one({"job_id": job_id}, {"$set": {"status": "completed", "progress": 1.0, "result": {
            "total_frames_analyzed": len(results),
            "frame_analyses": results,
        }}})
    except Exception as e:
        logger.exception("Video job failed")
        await db.video_jobs.update_one({"job_id": job_id}, {"$set": {"status": "failed", "message": str(e)}})
    finally:
        # Clean temp file
        try:
            os.remove(video_path)
        except Exception:
            pass
        JOB_TASKS.pop(job_id, None)


# ----------------------------
# Routes
# ----------------------------
@api_router.get("/")
async def root():
    return {"message": "SeaClean Vision API is up"}


@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_obj = StatusCheck(**input.model_dump())
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.status_checks.insert_one(doc)
    return status_obj


@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    for c in checks:
        if isinstance(c.get('timestamp'), str):
            c['timestamp'] = datetime.fromisoformat(c['timestamp'])
    return checks


@api_router.get("/health")
async def health():
    return {
        "ok": True,
        "gemini": bool(os.environ.get("GEMINI_API_KEY")),
        "openai": bool(os.environ.get("OPENAI_API_KEY")),
    }


@api_router.post("/vision/detect-image", response_model=ImageDetectResponse)
async def detect_image(file: UploadFile = File(...)):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    data = await file.read()
    res = await gemini_detect_objects(data, mime_type=file.content_type or "image/jpeg")
    if 'error' in res:
        raise HTTPException(status_code=500, detail=res)
    return res


@api_router.post("/video/jobs", response_model=VideoJobCreateResponse)
async def create_video_job(background_tasks: BackgroundTasks, file: UploadFile = File(...), fps: float = 1.0, max_frames: int = 60):
    if not file.content_type.startswith("video/"):
        raise HTTPException(status_code=400, detail="File must be a video")
    content = await file.read()
    # Save to temp file
    suffix = os.path.splitext(file.filename or "upload.mp4")[1] or ".mp4"
    tmp_path = str(ROOT_DIR / f"tmp_{uuid.uuid4()}{suffix}")
    with open(tmp_path, 'wb') as f:
        f.write(content)

    job_id = str(uuid.uuid4())
    await db.video_jobs.insert_one({
        "job_id": job_id,
        "status": "queued",
        "progress": 0.0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })

    # Launch async processing
    task = asyncio.create_task(process_video_job(job_id, tmp_path, fps=fps, max_frames=max_frames))
    JOB_TASKS[job_id] = task

    return {"job_id": job_id, "status": "queued"}


@api_router.get("/video/jobs/{job_id}/status", response_model=VideoJobStatusResponse)
async def get_video_job_status(job_id: str):
    doc = await db.video_jobs.find_one({"job_id": job_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Job not found")
    return {
        "job_id": job_id,
        "status": doc.get("status", "unknown"),
        "progress": float(doc.get("progress", 0.0)),
        "message": doc.get("message"),
    }


@api_router.get("/video/jobs/{job_id}/result", response_model=VideoJobResultResponse)
async def get_video_job_result(job_id: str):
    doc = await db.video_jobs.find_one({"job_id": job_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Job not found")
    if doc.get("status") != "completed":
        raise HTTPException(status_code=202, detail={"status": doc.get("status"), "progress": doc.get("progress", 0.0)})
    result = doc.get("result") or {}
    return {
        "job_id": job_id,
        "status": "completed",
        "total_frames_analyzed": int(result.get("total_frames_analyzed", 0)),
        "frame_analyses": result.get("frame_analyses", []),
    }


@api_router.post("/dataset/synthetic")
async def dataset_synthetic(body: SyntheticGenRequest):
    # Generate images via OpenAI and auto-annotate via Gemini
    try:
        openai_client = ensure_openai_client()
    except HTTPException as e:
        raise e

    images_info = []
    try:
        resp = openai_client.images.generate(
            model="gpt-image-1",
            prompt=body.prompt,
            size=body.size,
            quality=body.quality,
            n=body.count,
            response_format="b64_json",
        )
        for i, d in enumerate(resp.data):
            b64 = d.b64_json
            img_bytes = base64.b64decode(b64)
            # annotate with gemini
            det = await gemini_detect_objects(img_bytes, mime_type="image/png")
            rec = {
                "index": i,
                "revised_prompt": getattr(d, 'revised_prompt', None),
                "annotation": det,
            }
            images_info.append(rec)
        return {"count": len(images_info), "items": images_info}
    except Exception as e:
        logger.exception("Synthetic generation failed")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.post("/dataset/seed")
async def dataset_seed(body: AutoSourceRequest):
    # MVP: return curated CC image URLs and optional annotations
    curated = [
        "https://images.unsplash.com/photo-1621451537084-482c73073a0f",
        "https://images.unsplash.com/photo-1706612203556-dc8ecaf892b5",
        "https://images.unsplash.com/photo-1708864162641-c748729de0b3",
        "https://images.unsplash.com/photo-1685700324438-d8644d7ec3bb",
        "https://images.unsplash.com/photo-1559608520-25d5b139f1c0",
        "https://images.unsplash.com/photo-1565803973888-271ea4068fa0",
    ][: body.count]
    return {"keywords": body.keywords, "items": curated}


# Include the router in the main app
app.include_router(api_router)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()