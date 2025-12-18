from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from app.models.schemas import UploadResponse
from app.services.file_processor import FileProcessor
from app.services.embedding_service import EmbeddingService
from app.services.qdrant_service import QdrantService
from app.config import UPLOAD_DIR, ALLOWED_EXTENSIONS
import os
import uuid
import aiofiles
import logging
from pathlib import Path

# Set up logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

router = APIRouter()

# In-memory job storage (replace with database in production)
jobs = {}

async def process_upload_background(job_id: str, file_path: str, file_extension: str):
    """Background task to process file upload"""
    try:
        logger.info(f"🚀 Starting processing for job_id: {job_id}, file: {os.path.basename(file_path)}")
        jobs[job_id]['status'] = 'processing'
        
        # Extract text
        logger.info(f"📄 Extracting text from {file_extension} file...")
        text = FileProcessor.process_file(file_path, file_extension)
        logger.info(f"✅ Text extracted. Length: {len(text)} characters")
        
        # Chunk text
        logger.info("✂️ Chunking text...")
        chunks = FileProcessor.chunk_text(text)
        logger.info(f"✅ Created {len(chunks)} chunks")
        
        # Create embeddings
        logger.info("🔮 Creating embeddings with OpenAI...")
        chunks_with_embeddings = EmbeddingService.embed_chunks(chunks)
        logger.info(f"✅ Created {len(chunks_with_embeddings)} embeddings")
        
        # Store in Qdrant
        logger.info("💾 Storing vectors in Qdrant...")
        metadata = {
            'filename': os.path.basename(file_path),
            'file_type': file_extension,
            'total_chunks': len(chunks)
        }
        QdrantService.upsert_chunks(chunks_with_embeddings, job_id, metadata)
        logger.info(f"✅ Stored {len(chunks_with_embeddings)} vectors in Qdrant")
        
        # Update job status
        jobs[job_id]['status'] = 'completed'
        jobs[job_id]['text'] = text
        jobs[job_id]['chunks_count'] = len(chunks)
        logger.info(f"🎉 Processing completed for job_id: {job_id}")
        
        # Clean up file
        os.remove(file_path)
        logger.info(f"🗑️ Cleaned up file: {file_path}")
        
    except Exception as e:
        logger.error(f"❌ Error processing job {job_id}: {str(e)}", exc_info=True)
        jobs[job_id]['status'] = 'failed'
        jobs[job_id]['error'] = str(e)

@router.post("/upload", response_model=UploadResponse)
async def upload_file(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...)
):
    """Upload a file and process it in the background"""
    
    # Validate file extension
    file_extension = Path(file.filename).suffix.lower()
    if file_extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File type {file_extension} not allowed. Allowed types: {ALLOWED_EXTENSIONS}"
        )
    
    # Generate job ID
    job_id = str(uuid.uuid4())
    
    # Create upload directory
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    
    # Save file
    file_path = os.path.join(UPLOAD_DIR, f"{job_id}{file_extension}")
    async with aiofiles.open(file_path, 'wb') as f:
        content = await file.read()
        await f.write(content)
    
    # Initialize job
    jobs[job_id] = {
        'status': 'pending',
        'filename': file.filename,
        'file_type': file_extension
    }
    
    # Process in background
    background_tasks.add_task(
        process_upload_background,
        job_id,
        file_path,
        file_extension
    )
    
    return UploadResponse(
        job_id=job_id,
        status='pending',
        message="File uploaded successfully. Processing in background."
    )

@router.get("/upload/status/{job_id}")
async def get_upload_status(job_id: str):
    """Get status of upload job"""
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    return jobs[job_id]

@router.get("/jobs")
async def list_all_jobs():
    """List all upload jobs"""
    return {
        "total_jobs": len(jobs),
        "jobs": [
            {
                "job_id": job_id,
                "status": job_data.get("status"),
                "filename": job_data.get("filename"),
                "file_type": job_data.get("file_type"),
                "chunks_count": job_data.get("chunks_count", 0)
            }
            for job_id, job_data in jobs.items()
        ]
    }

@router.get("/verify/vectors/{job_id}")
async def verify_vectors(job_id: str):
    """Verify if vectors exist in Qdrant for a job_id"""
    from app.config import qdrant_client, QDRANT_COLLECTION_NAME
    from qdrant_client.models import Filter, FieldCondition, MatchValue
    
    try:
        # Check if collection exists
        collections = qdrant_client.get_collections().collections
        collection_names = [col.name for col in collections]
        
        if QDRANT_COLLECTION_NAME not in collection_names:
            return {
                "status": "error",
                "message": f"Collection '{QDRANT_COLLECTION_NAME}' does not exist"
            }
        
        # Count vectors for this job_id
        result = qdrant_client.scroll(
            collection_name=QDRANT_COLLECTION_NAME,
            scroll_filter=Filter(
                must=[
                    FieldCondition(
                        key="job_id",
                        match=MatchValue(value=job_id)
                    )
                ]
            ),
            limit=100
        )
        
        vectors = result[0]  # List of points
        total_count = len(vectors)
        
        return {
            "status": "success",
            "job_id": job_id,
            "vectors_found": total_count,
            "collection": QDRANT_COLLECTION_NAME,
            "sample_vectors": [
                {
                    "id": str(v.id),
                    "text_preview": v.payload.get('text', '')[:100] + "..." if len(v.payload.get('text', '')) > 100 else v.payload.get('text', ''),
                    "metadata": v.payload.get('metadata', {})
                }
                for v in vectors[:3]  # Show first 3 as samples
            ]
        }
    except Exception as e:
        return {
            "status": "error",
            "message": str(e)
        }

