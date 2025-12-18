from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct
from typing import List, Dict, Optional
from app.config import qdrant_client, QDRANT_COLLECTION_NAME
import uuid

class QdrantService:
    @staticmethod
    def ensure_collection_exists():
        """Create collection if it doesn't exist"""
        collections = qdrant_client.get_collections().collections
        collection_names = [col.name for col in collections]
        
        if QDRANT_COLLECTION_NAME not in collection_names:
            qdrant_client.create_collection(
                collection_name=QDRANT_COLLECTION_NAME,
                vectors_config=VectorParams(
                    size=1536,  # OpenAI text-embedding-3-small dimension
                    distance=Distance.COSINE
                )
            )
    
    @staticmethod
    def upsert_chunks(chunks: List[Dict], job_id: str, metadata: Dict):
        """Upsert chunks to Qdrant"""
        QdrantService.ensure_collection_exists()
        
        points = []
        for chunk in chunks:
            point = PointStruct(
                id=str(uuid.uuid4()),
                vector=chunk['embedding'],
                payload={
                    'text': chunk['text'],
                    'chunk_id': chunk['chunk_id'],
                    'job_id': job_id,
                    'metadata': metadata
                }
            )
            points.append(point)
        
        qdrant_client.upsert(
            collection_name=QDRANT_COLLECTION_NAME,
            points=points
        )
    
    @staticmethod
    def search(query_embedding: List[float], top_k: int = 5, job_id: Optional[str] = None) -> List[Dict]:
        """Search for similar vectors"""
        QdrantService.ensure_collection_exists()
        
        from qdrant_client.models import Filter, FieldCondition, MatchValue
        
        query_filter = None
        if job_id:
            query_filter = Filter(
                must=[
                    FieldCondition(
                        key="job_id",
                        match=MatchValue(value=job_id)
                    )
                ]
            )
        
        # query_points accepts vector directly, with filter and limit as separate params
        results = qdrant_client.query_points(
            collection_name=QDRANT_COLLECTION_NAME,
            query=query_embedding,  # Pass vector directly
            query_filter=query_filter,
            limit=top_k
        )
        
        return [
            {
                'text': point.payload.get('text', ''),
                'score': getattr(point, 'score', 1.0),
                'metadata': point.payload.get('metadata', {})
            }
            for point in results.points
        ]
    
    @staticmethod
    def get_all_chunks_for_job(job_id: str) -> List[Dict]:
        """Get all chunks for a specific job_id using scroll"""
        QdrantService.ensure_collection_exists()
        
        from qdrant_client.models import Filter, FieldCondition, MatchValue
        
        query_filter = Filter(
            must=[
                FieldCondition(
                    key="job_id",
                    match=MatchValue(value=job_id)
                )
            ]
        )
        
        # Use scroll to get all points for this job
        scroll_result = qdrant_client.scroll(
            collection_name=QDRANT_COLLECTION_NAME,
            scroll_filter=query_filter,
            limit=100  # Get up to 100 chunks
        )
        
        points = scroll_result[0]  # First element is the list of points
        
        return [
            {
                'text': point.payload.get('text', ''),
                'score': 1.0,  # No score for scroll
                'metadata': point.payload.get('metadata', {})
            }
            for point in points
        ]


