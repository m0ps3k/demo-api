import json
import os
import re
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

app = FastAPI(openapi_url=None, docs_url=None, redoc_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("DEMO_ALLOWED_ORIGIN", "http://localhost:8080")],
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
    expose_headers=["Location"],
)
tasks = json.loads((Path(__file__).parent.parent / "fixtures.json").read_text(encoding="utf-8"))
bad_body = "Expected title (1–120 characters) and optional status (open or done)"


def error(status, code, message):
    return JSONResponse({"code": code, "message": message}, status_code=status)


@app.middleware("http")
async def require_token(request, call_next):
    if request.method != "OPTIONS" and request.url.path.startswith("/tasks"):
        if request.headers.get("authorization") != "Bearer tasks-demo-token":
            response = error(401, "unauthorized", "Bearer token is required")
            origin = os.getenv("DEMO_ALLOWED_ORIGIN", "http://localhost:8080")
            if request.headers.get("origin") == origin:
                response.headers["Access-Control-Allow-Origin"] = origin
                response.headers["Vary"] = "Origin"
            return response
    return await call_next(request)


@app.get("/tasks")
async def list_tasks(request: Request):
    statuses = request.query_params.getlist("status")
    if not statuses:
        return tasks
    if statuses[0] not in ("open", "done"):
        return error(400, "validation", "Invalid status")
    return [task for task in tasks if task["status"] == statuses[0]]


@app.get("/tasks/{task_id}")
async def get_task(task_id: str):
    if not re.fullmatch(r"[0-9]+", task_id) or not 1 <= int(task_id.lstrip("0")[:11] or "0") <= 2147483647:
        return error(400, "validation", "Invalid id")
    number = int(task_id.lstrip("0"))
    return next((task for task in tasks if task["id"] == number), None) or error(404, "not_found", "Task not found")


@app.post("/tasks")
async def create_task(request: Request):
    try:
        data = await request.json()
    except (ValueError, UnicodeDecodeError):
        return error(400, "validation", bad_body)
    if not isinstance(data, dict) or not isinstance(data.get("title"), str):
        return error(400, "validation", bad_body)
    title = data["title"].strip()
    status = data.get("status", "open")
    if not 1 <= len(title) <= 120 or status not in ("open", "done") or any(0xD800 <= ord(char) <= 0xDFFF for char in title):
        return error(400, "validation", bad_body)
    task = {"id": tasks[-1]["id"] + 1, "title": title, "status": status}
    tasks.append(task)
    return JSONResponse(task, status_code=201, headers={"Location": f"/tasks/{task['id']}"})
