from openai import OpenAI
from typing import List, Dict
from app.config import openai_client, EMBEDDING_MODEL

class EmbeddingService:
    @staticmethod
    def create_embedding(text: str) -> List[float]:
        """Create embedding for a single text"""
        response = openai_client.embeddings.create(
            model=EMBEDDING_MODEL,
            input=text
        )
        return response.data[0].embedding
    
    @staticmethod
    def create_embeddings_batch(texts: List[str]) -> List[List[float]]:
        """Create embeddings for multiple texts"""
        response = openai_client.embeddings.create(
            model=EMBEDDING_MODEL,
            input=texts
        )
        return [item.embedding for item in response.data]
    
    @staticmethod
    def embed_chunks(chunks: List[Dict]) -> List[Dict]:
        """Add embeddings to chunks"""
        texts = [chunk['text'] for chunk in chunks]
        embeddings = EmbeddingService.create_embeddings_batch(texts)
        
        for i, chunk in enumerate(chunks):
            chunk['embedding'] = embeddings[i]
        
        return chunks


