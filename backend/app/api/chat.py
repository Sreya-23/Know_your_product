from fastapi import APIRouter, HTTPException
from app.models.schemas import ChatRequest, ChatResponse
from app.services.embedding_service import EmbeddingService
from app.services.qdrant_service import QdrantService
from app.config import openai_client, OPENAI_MODEL
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Chat endpoint with RAG (Retrieval-Augmented Generation)"""
    try:
        logger.info(f"💬 Chat request received. Message: {request.message[:50]}...")
        
        # Create embedding for the query
        logger.info("🔮 Creating query embedding...")
        query_embedding = EmbeddingService.create_embedding(request.message)
        logger.info("✅ Query embedding created")
        
        # Search in Qdrant for relevant chunks
        logger.info("🔍 Searching Qdrant for relevant chunks...")
        top_k = 5
        relevant_chunks = QdrantService.search(
            query_embedding, 
            top_k=top_k, 
            job_id=request.job_id
        )
        logger.info(f"✅ Found {len(relevant_chunks)} relevant chunks")
        
        # If no chunks found, provide a helpful response
        if not relevant_chunks:
            if request.job_id:
                return ChatResponse(
                    reply="I couldn't find any relevant information in the uploaded documents for this question. Please make sure the document has been processed and try asking a different question.",
                    sources=[]
                )
            else:
                return ChatResponse(
                    reply="Please upload a document first, or specify a job_id to search within specific documents.",
                    sources=[]
                )
        
        # Build context from retrieved chunks
        context = "\n\n".join([
            f"Document excerpt {i+1}:\n{chunk['text']}"
            for i, chunk in enumerate(relevant_chunks)
        ])
        
        # Create prompt with context
        system_prompt = """You are a helpful AI assistant that answers questions based on the provided document context.
Use only the information from the context to answer questions. If the context doesn't contain enough information, say so.
Be concise and accurate."""
        
        user_prompt = f"""Context from documents:
{context}

Question: {request.message}

Answer based on the context above:"""
        
        # Generate response using OpenAI
        logger.info("🤖 Generating response with LLM...")
        response = openai_client.chat.completions.create(
            model=OPENAI_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.7,
            max_tokens=500
        )
        
        reply = response.choices[0].message.content
        logger.info(f"✅ Response generated: {reply[:50]}...")
        
        return ChatResponse(
            reply=reply,
            sources=[
                {
                    "text": chunk['text'][:200] + "..." if len(chunk['text']) > 200 else chunk['text'],
                    "score": chunk['score'],
                    "metadata": chunk['metadata']
                }
                for chunk in relevant_chunks
            ]
        )
        
    except Exception as e:
        logger.error(f"❌ Error in chat endpoint: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Chat error: {str(e)}")

