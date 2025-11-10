# backend/core.py (NEW FILE)

import os
import chromadb
from sentence_transformers import SentenceTransformer
import google.generativeai as genai
from openai import OpenAI
from database import settings  

CHROMA_PATH = "/app/chroma_db" 
client = chromadb.PersistentClient(path=CHROMA_PATH)
collection = client.get_or_create_collection(name="documents")

EMBEDDING_MODEL_NAME = "all-MiniLM-L6-v2"
print("Loading embedding model...")
embedding_model = SentenceTransformer(EMBEDDING_MODEL_NAME, cache_folder="/root/.cache/huggingface/hub")
print("Embedding model loaded.")

genai.configure(api_key=settings.GEMINI_API_KEY)
print("Google AI configured.")

openrouter_client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=settings.OPENROUTER_API_KEY,
)
print("OpenRouter client configured.")

YDC_API_URL = "https://api.ydc-index.io/v1/search"
YDC_API_KEY = settings.YDC_API_KEY
print("You.com search configured.")