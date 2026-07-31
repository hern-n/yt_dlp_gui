import os
import hmac
import hashlib
import yt_dlp
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.responses import JSONResponse, RedirectResponse, PlainTextResponse

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def load_dotenv():
    env_path = os.path.join(BASE_DIR, ".env")
    if os.path.exists(env_path):
        with open(env_path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, _, value = line.partition("=")
                key = key.strip()
                value = value.strip().strip("'\"")
                if key and not os.environ.get(key):
                    os.environ[key] = value

load_dotenv()

app = FastAPI(docs_url=None, redoc_url=None)

PASSWORD = os.environ.get("ACCESS_PASSWORD", "")

DEFAULT_FORMAT = "bestvideo+bestaudio/best"


def verify_token(token: str) -> bool:
    if not PASSWORD:
        return False
    parts = token.split(".")
    if len(parts) != 2:
        return False
    expected = hmac.new(PASSWORD.encode(), parts[0].encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, parts[1])


async def check_auth(request: Request):
    token = ""
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        token = auth.removeprefix("Bearer ")
    else:
        cookie = request.cookies.get("ytdlp_auth")
        if cookie:
            token = cookie
    if not token or not verify_token(token):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid auth token")


@app.get("/api/info")
async def get_info(request: Request, url: str, format: str = DEFAULT_FORMAT):
    await check_auth(request)

    ydl_opts = {
        "format": format.replace(" ", "+"),
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            if "entries" in info and info["entries"]:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Playlists are not supported")
            data = ydl.sanitize_info(info)
    except yt_dlp.utils.DownloadError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

    formats = []
    for f in data.get("formats", []):
        url_value = f.get("url")
        if not url_value:
            continue
        format_id = f.get("format_id", "")
        ext = f.get("ext", "")
        resolution = None
        if f.get("height") and f.get("width"):
            resolution = f"{f['width']}x{f['height']}"
        filesize = f.get("filesize") or f.get("filesize_approx")
        format_note = f.get("format_note", "")
        vcodec = f.get("vcodec", "none")
        acodec = f.get("acodec", "none")

        if vcodec != "none" and acodec != "none":
            fmt_type = "video+audio"
        elif vcodec != "none":
            fmt_type = "video"
        elif acodec != "none":
            fmt_type = "audio"
        else:
            fmt_type = "unknown"

        formats.append({
            "format_id": format_id,
            "ext": ext,
            "resolution": resolution,
            "filesize": filesize,
            "format_note": format_note,
            "vcodec": vcodec,
            "acodec": acodec,
            "type": fmt_type,
            "url": url_value,
        })

    return JSONResponse({
        "title": data.get("title", ""),
        "thumbnail": data.get("thumbnail", ""),
        "duration": data.get("duration"),
        "webpage_url": data.get("webpage_url", ""),
        "uploader": data.get("uploader", ""),
        "formats": formats,
    })


@app.get("/api/download")
async def download(request: Request, url: str, format: str = DEFAULT_FORMAT):
    await check_auth(request)

    ydl_opts = {
        "format": format.replace(" ", "+"),
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            if "entries" in info and info["entries"]:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Playlists are not supported")
    except yt_dlp.utils.DownloadError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

    direct_url = info.get("url")
    if not direct_url:
        requested = info.get("requested_formats")
        if requested and len(requested) > 0:
            direct_url = requested[0].get("url")
    if not direct_url:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No downloadable stream found")

    return RedirectResponse(direct_url)
