from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class UploadResponse(BaseModel):
    job_id: str
    status: str
    message: str

class SummaryResponse(BaseModel):
    job_id: str
    title: str
    summary: str
    tags: List[str]
    confidence: float
    metadata: Dict[str, Any]
    created_at: datetime

class ChatRequest(BaseModel):
    message: str
    job_id: Optional[str] = None

class ChatResponse(BaseModel):
    reply: str
    sources: List[Dict[str, Any]]

class SearchResponse(BaseModel):
    query: str
    results: List[Dict[str, Any]]


