from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import upload, chat, summary

app = FastAPI(title="Product Insight Hub API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Change to specific origins in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(upload.router, prefix="/api", tags=["upload"])
app.include_router(chat.router, prefix="/api", tags=["chat"])
app.include_router(summary.router, prefix="/api", tags=["summary"])

@app.get("/")
async def root():
    return {"message": "Product Insight Hub API", "status": "running"}

@app.get("/health")
async def health():
    return {"status": "healthy"}


