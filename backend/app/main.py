import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .rag import retrieve, DOCUMENTS

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

app = FastAPI(title="SahayakAI Prototype API", version="0.1.0")

origin = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin, "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

TICKETS = []
CONVERSATIONS = []

class ChatRequest(BaseModel):
    message: str
    department: str = "Procurement"

class TicketRequest(BaseModel):
    department: str
    question: str
    priority: str = "Medium"
    details: str = ""

def grounded_answer(message: str, sources: list[dict]):
    if not sources:
        return (
            "I couldn't find sufficient information in the verified demo knowledge base "
            "to answer this confidently. You can raise a helpdesk request for an officer."
        )
    src = sources[0]
    return (
        f"Based on the verified demo knowledge for {src['department']}, "
        f"the next step is to follow the procedure described in {src['title']}, "
        f"Section {src['section']}. For this prototype, review the required details "
        f"and supporting document before continuing. Please verify the applicable official "
        f"government procedure before using this in a real workflow."
    )

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "SahayakAI"}

@app.get("/api/departments")
def departments():
    return {"departments": ["All", "Procurement", "Finance", "HR", "Administration", "IT"]}

@app.post("/api/chat")
def chat(req: ChatRequest):
    sources = retrieve(req.message, req.department)
    answer = grounded_answer(req.message, sources)
    item = {
        "id": str(uuid.uuid4()),
        "role": "assistant",
        "content": answer,
        "sources": sources,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    CONVERSATIONS.append({"user": req.message, "assistant": item})
    return item

@app.get("/api/documents")
def documents():
    return {"documents": DOCUMENTS}

@app.post("/api/documents")
async def upload_document(file: UploadFile = File(...)):
    # Demo-only upload endpoint. The file is acknowledged; production indexing should
    # parse, chunk, embed and version the document before activating it.
    return {
        "message": "Document received for demo processing.",
        "filename": file.filename,
        "status": "PENDING REVIEW",
    }

@app.post("/api/tickets")
def create_ticket(req: TicketRequest):
    ticket = {
        "id": "SAH-" + str(len(TICKETS) + 1001),
        "department": req.department,
        "question": req.question,
        "priority": req.priority,
        "details": req.details,
        "status": "OPEN",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    TICKETS.append(ticket)
    return ticket

@app.get("/api/tickets")
def tickets():
    return {"tickets": TICKETS}

@app.get("/api/analytics")
def analytics():
    return {
        "total_documents": len(DOCUMENTS),
        "total_queries": len(CONVERSATIONS),
        "resolved_queries": max(0, len(CONVERSATIONS) - len(TICKETS)),
        "open_tickets": len([t for t in TICKETS if t["status"] == "OPEN"]),
    }
