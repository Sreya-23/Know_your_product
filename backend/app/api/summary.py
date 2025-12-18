from fastapi import APIRouter, HTTPException
from app.models.schemas import SummaryResponse
from app.services.embedding_service import EmbeddingService
from app.services.qdrant_service import QdrantService
from app.config import openai_client, OPENAI_MODEL
from app.api.upload import jobs
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/summary/{job_id}", response_model=SummaryResponse)
async def get_summary(job_id: str):
    """Generate product summary using RAG"""
    try:
        logger.info(f"📊 Generating summary for job_id: {job_id}")
        
        # Get all chunks for this job from Qdrant (even if job not in memory)
        logger.info("🔍 Retrieving all chunks from Qdrant...")
        chunks = QdrantService.get_all_chunks_for_job(job_id)
        logger.info(f"✅ Retrieved {len(chunks)} chunks")
        
        if not chunks:
            raise HTTPException(status_code=404, detail="No content found for this job. The job may not exist or processing may not be complete.")
        
        # Try to get job info from memory, but use defaults if not available
        job = jobs.get(job_id, {})
        job_status = job.get('status', 'unknown')
        
        # Warn if job is still processing
        if job_status == 'processing':
            logger.warning(f"⚠️ Job {job_id} is still processing, but attempting to generate summary from available chunks")
        
        # Build context from all chunks
        context = "\n\n".join([chunk['text'] for chunk in chunks])
        
        # Create prompt for summary generation
        system_prompt = """You are an expert product analyst. Generate a concise, structured product summary from the provided document content.
Extract key information about the product's purpose, features, target users, and functionality."""
        
        user_prompt = f"""Based on the following document content, generate a product summary:

{context}

Please provide:
1. A clear title for the product
2. A comprehensive summary (2-3 paragraphs)
3. Key tags/categories (5-10 tags)
4. Confidence level (0.0 to 1.0) based on how complete the information is

Format your response as JSON:
{{
  "title": "Product Title",
  "summary": "Detailed summary...",
  "tags": ["tag1", "tag2", "tag3"],
  "confidence": 0.85
}}"""
        
        # Generate summary using OpenAI
        logger.info("🤖 Generating summary with LLM...")
        response = openai_client.chat.completions.create(
            model=OPENAI_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.3,  # Lower temperature for more consistent summaries
            max_tokens=800
        )
        
        import json
        summary_text = response.choices[0].message.content
        
        # Try to parse JSON from response
        try:
            # Extract JSON from markdown code blocks if present
            if "```json" in summary_text:
                summary_text = summary_text.split("```json")[1].split("```")[0].strip()
            elif "```" in summary_text:
                summary_text = summary_text.split("```")[1].split("```")[0].strip()
            
            summary_data = json.loads(summary_text)
        except json.JSONDecodeError:
            # Fallback: create summary from text
            logger.warning("⚠️ Could not parse JSON, using fallback")
            lines = summary_text.split('\n')
            title = lines[0].replace('#', '').strip() if lines else "Product Summary"
            summary = summary_text[:500]  # First 500 chars
            tags = []
            confidence = 0.7
            
            summary_data = {
                "title": title,
                "summary": summary,
                "tags": tags,
                "confidence": confidence
            }
        
        logger.info(f"✅ Summary generated: {summary_data.get('title', 'N/A')}")
        
        return SummaryResponse(
            job_id=job_id,
            title=summary_data.get("title", "Product Summary"),
            summary=summary_data.get("summary", "Summary not available"),
            tags=summary_data.get("tags", []),
            confidence=summary_data.get("confidence", 0.7),
            metadata={
                "filename": job.get("filename", "unknown"),
                "file_type": job.get("file_type", "unknown"),
                "chunks_count": len(chunks)  # Use actual chunks count
            },
            created_at=datetime.now()
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error generating summary: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Summary generation error: {str(e)}")

