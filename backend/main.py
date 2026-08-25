from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from PIL import Image, ImageFilter, ImageEnhance
from pathlib import Path
import shutil
import uuid
import cv2
import torch
from io import BytesIO
from urllib.request import urlretrieve
import subprocess
import tempfile
import os

from basicsr.archs.rrdbnet_arch import RRDBNet
from realesrgan import RealESRGANer


app = FastAPI(title="imuma API")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


ALLOWED_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/bmp",
}
WEIGHTS_DIR = Path("weights")
WEIGHTS_DIR.mkdir(exist_ok=True)

MODEL_PATH = WEIGHTS_DIR / "RealESRGAN_x4plus.pth"

MODEL_URL = (
    "https://github.com/xinntao/Real-ESRGAN/releases/download/"
    "v0.1.0/RealESRGAN_x4plus.pth"
)
UPSCAYL_BIN = r"C:\Program Files\Upscayl\resources\bin\upscayl-bin.exe"

UPSCAYL_MODELS = r"C:\Program Files\Upscayl\resources\models"

RESCUE_MODEL = "high-fidelity-4x"
_ai_upsampler = None


def get_ai_upsampler():
    global _ai_upsampler

    if _ai_upsampler is not None:
        return _ai_upsampler

    if not MODEL_PATH.exists():
        print("Downloading Real-ESRGAN model...")
        urlretrieve(MODEL_URL, MODEL_PATH)
        print("Model downloaded.")

    model = RRDBNet(
        num_in_ch=3,
        num_out_ch=3,
        num_feat=64,
        num_block=23,
        num_grow_ch=32,
        scale=4,
    )

    _ai_upsampler = RealESRGANer(
        scale=4,
        model_path=str(MODEL_PATH),
        model=model,
        tile=0,
        tile_pad=10,
        pre_pad=0,
        half=torch.cuda.is_available(),
    )

    return _ai_upsampler


@app.get("/")
def root():
    return {
        "message": "imuma backend is alive ♡"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }


@app.post("/api/image/info")
async def image_info(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format"
        )

    extension = Path(file.filename).suffix.lower()

    file_id = str(uuid.uuid4())

    save_path = UPLOAD_DIR / f"{file_id}{extension}"

    with save_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        with Image.open(save_path) as image:
            width, height = image.size
            image_format = image.format

        file_size = save_path.stat().st_size

        return {
            "id": file_id,
            "filename": file.filename,
            "format": image_format,
            "width": width,
            "height": height,
            "file_size": file_size,
            "file_size_kb": round(file_size / 1024, 2),
        }

    except Exception:
        save_path.unlink(missing_ok=True)

        raise HTTPException(
            status_code=400,
            detail="Could not read image"
        )
@app.post("/api/image/convert")
async def convert_image(
    file: UploadFile = File(...),
    output_format: str = "png",
    quality: int = 90,
):
    output_format = output_format.lower()

    supported_formats = {
        "png": "PNG",
        "jpg": "JPEG",
        "jpeg": "JPEG",
        "webp": "WEBP",
        "bmp": "BMP",
    }

    if output_format not in supported_formats:
        raise HTTPException(
            status_code=400,
            detail="Unsupported output format",
        )

    if not 1 <= quality <= 100:
        raise HTTPException(
            status_code=400,
            detail="Quality must be between 1 and 100",
        )

    try:
        contents = await file.read()

        image = Image.open(BytesIO(contents))

        pillow_format = supported_formats[output_format]

        output_buffer = BytesIO()

        # JPEG does not support transparency
        if pillow_format == "JPEG":
            if image.mode in ("RGBA", "LA"):
                background = Image.new(
                    "RGB",
                    image.size,
                    (255, 255, 255),
                )

                alpha = image.getchannel("A")

                background.paste(
                    image.convert("RGB"),
                    mask=alpha,
                )

                image = background

            else:
                image = image.convert("RGB")

        save_options = {}

        if pillow_format in ("JPEG", "WEBP"):
            save_options["quality"] = quality

        if pillow_format == "PNG":
            save_options["optimize"] = True

        image.save(
            output_buffer,
            format=pillow_format,
            **save_options,
        )

        output_buffer.seek(0)

        media_types = {
            "PNG": "image/png",
            "JPEG": "image/jpeg",
            "WEBP": "image/webp",
            "BMP": "image/bmp",
        }

        filename_stem = Path(file.filename).stem

        final_extension = output_format

        return StreamingResponse(
            output_buffer,
            media_type=media_types[pillow_format],
            headers={
                "Content-Disposition":
                    f'attachment; filename="imuma-{filename_stem}.{final_extension}"'
            },
        )

    except HTTPException:
        raise

    except Exception as error:
        print("CONVERT ERROR:", error)

        raise HTTPException(
            status_code=500,
            detail=f"Could not convert image: {str(error)}",
        )
@app.post("/api/image/wallpaper")
async def create_wallpaper(
    file: UploadFile = File(...),
    width: int = 1920,
    height: int = 1080,
    mode: str = "crop",
    enhance: bool = False,
):
    allowed_resolutions = {
        (1920, 1080),
        (2560, 1440),
        (3840, 2160),
    }

    if (width, height) not in allowed_resolutions:
        raise HTTPException(
            status_code=400,
            detail="Unsupported wallpaper resolution",
        )

    if mode not in {"fit", "crop"}:
        raise HTTPException(
            status_code=400,
            detail="Mode must be 'fit' or 'crop'",
        )

    try:
        contents = await file.read()

        image = Image.open(BytesIO(contents))
        image = image.convert("RGB")

        target_size = (width, height)

        # -------------------------
        # CROP MODE
        # -------------------------

        if mode == "crop":
            source_ratio = image.width / image.height
            target_ratio = width / height

            if source_ratio > target_ratio:
                # source is wider than target
                new_height = height
                new_width = round(
                    image.width * (height / image.height)
                )
            else:
                # source is taller than target
                new_width = width
                new_height = round(
                    image.height * (width / image.width)
                )

            resized = image.resize(
                (new_width, new_height),
                Image.Resampling.LANCZOS,
            )

            left = (new_width - width) // 2
            top = (new_height - height) // 2

            wallpaper = resized.crop(
                (
                    left,
                    top,
                    left + width,
                    top + height,
                )
            )

        # -------------------------
        # FIT MODE
        # -------------------------

        else:
            # blurred image fills background
            background = image.copy()

            source_ratio = background.width / background.height
            target_ratio = width / height

            if source_ratio > target_ratio:
                bg_height = height
                bg_width = round(
                    background.width *
                    (height / background.height)
                )
            else:
                bg_width = width
                bg_height = round(
                    background.height *
                    (width / background.width)
                )

            background = background.resize(
                (bg_width, bg_height),
                Image.Resampling.LANCZOS,
            )

            bg_left = (bg_width - width) // 2
            bg_top = (bg_height - height) // 2

            background = background.crop(
                (
                    bg_left,
                    bg_top,
                    bg_left + width,
                    bg_top + height,
                )
            )

            background = background.filter(
                ImageFilter.GaussianBlur(radius=30)
            )

            # slightly darken background
            background = ImageEnhance.Brightness(
                background
            ).enhance(0.65)

            # resize foreground while preserving full image
            image.thumbnail(
                target_size,
                Image.Resampling.LANCZOS,
            )

            wallpaper = background

            x = (width - image.width) // 2
            y = (height - image.height) // 2

            wallpaper.paste(
                image,
                (x, y),
            )

        # -------------------------
        # OPTIONAL ENHANCEMENT
        # -------------------------

        if enhance:
            wallpaper = wallpaper.filter(
                ImageFilter.UnsharpMask(
                    radius=1.5,
                    percent=115,
                    threshold=3,
                )
            )

            wallpaper = ImageEnhance.Contrast(
                wallpaper
            ).enhance(1.04)

        # -------------------------
        # SAVE
        # -------------------------

        output_buffer = BytesIO()

        wallpaper.save(
            output_buffer,
            format="PNG",
            optimize=True,
        )

        output_buffer.seek(0)

        filename_stem = Path(file.filename or "wallpaper").stem

        safe_filename = "".join(
            char if char.isascii() and (char.isalnum() or char in "-_")
            else "_"
            for char in filename_stem
        )

        return StreamingResponse(
            output_buffer,
            media_type="image/png",
            headers={
                "Content-Disposition":
                    f'attachment; filename="imuma-{safe_filename}-{width}x{height}.png"'
            },
        )

    except HTTPException:
        raise

    except Exception as error:
        print("WALLPAPER ERROR:", error)

        raise HTTPException(
            status_code=500,
            detail=f"Could not create wallpaper: {str(error)}",
        )
@app.post("/api/image/rescue")
async def rescue_image(
    file: UploadFile = File(...),
    scale: int = 4,
):
    if scale not in {2, 3, 4}:
        raise HTTPException(
            status_code=400,
            detail="Scale must be 2, 3, or 4",
        )

    if not os.path.exists(UPSCAYL_BIN):
        raise HTTPException(
            status_code=500,
            detail="Upscayl engine was not found",
        )

    model_bin = os.path.join(
        UPSCAYL_MODELS,
        f"{RESCUE_MODEL}.bin",
    )

    model_param = os.path.join(
        UPSCAYL_MODELS,
        f"{RESCUE_MODEL}.param",
    )

    if not os.path.exists(model_bin) or not os.path.exists(model_param):
        raise HTTPException(
            status_code=500,
            detail="High Fidelity model was not found",
        )

    temp_dir = tempfile.mkdtemp(prefix="imuma-rescue-")

    input_path = os.path.join(
        temp_dir,
        f"input-{uuid.uuid4().hex}.png",
    )

    output_path = os.path.join(
        temp_dir,
        f"output-{uuid.uuid4().hex}.png",
    )

    try:
        # Read uploaded image
        contents = await file.read()

        # Decode with Pillow so JFIF/JPEG/WEBP/etc.
        # all become a safe PNG for the engine.
        image = Image.open(BytesIO(contents))

        if image.mode not in ("RGB", "RGBA"):
            image = image.convert("RGB")

        image.save(
            input_path,
            format="PNG",
        )

        command = [
            UPSCAYL_BIN,

            "-i",
            input_path,

            "-o",
            output_path,

            "-m",
            UPSCAYL_MODELS,

            "-n",
            RESCUE_MODEL,

            # High Fidelity is a native 4x model
            "-z",
            "4",

            # desired final scale
            "-s",
            str(scale),

            # Iris Xe = GPU 0
            "-g",
            "0",

            "-f",
            "png",
        ]

        print("RESCUE COMMAND:")
        print(command)

        result = subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=300,
        )

        print("UPSCAYL STDOUT:")
        print(result.stdout)

        print("UPSCAYL STDERR:")
        print(result.stderr)

        if result.returncode != 0:
            raise RuntimeError(
                result.stderr
                or result.stdout
                or "Upscaling failed"
            )

        if not os.path.exists(output_path):
            raise RuntimeError(
                "Upscayl finished but no output image was created"
            )

        with open(output_path, "rb") as output_file:
            rescued_bytes = output_file.read()

        output_buffer = BytesIO(rescued_bytes)
        output_buffer.seek(0)

        original_name = Path(
            file.filename or "image"
        ).stem

        return StreamingResponse(
            output_buffer,
            media_type="image/png",
            headers={
                "Content-Disposition":
                    f'attachment; filename="imuma-{original_name}-rescued-{scale}x.png"',

                "X-Imuma-Model":
                    "High-Fidelity-4x",

                "X-Imuma-Scale":
                    str(scale),
            },
        )

    except subprocess.TimeoutExpired:
        raise HTTPException(
            status_code=504,
            detail="Rescue took too long to complete",
        )

    except HTTPException:
        raise

    except Exception as error:
        print("RESCUE ERROR:", error)

        raise HTTPException(
            status_code=500,
            detail=f"Could not rescue image: {str(error)}",
        )

    finally:
        # Clean temporary files
        try:
            if os.path.exists(input_path):
                os.remove(input_path)

            if os.path.exists(output_path):
                os.remove(output_path)

            if os.path.exists(temp_dir):
                os.rmdir(temp_dir)

        except Exception as cleanup_error:
            print(
                "RESCUE CLEANUP ERROR:",
                cleanup_error,
            )