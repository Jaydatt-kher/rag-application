import os
import uuid
from sentence_transformers import SentenceTransformer
import chromadb
from dotenv import load_dotenv
from utils import translate_text

load_dotenv()

CHROMA_DIR = os.getenv("CHROMA_DIR", "chromadb")
os.makedirs(CHROMA_DIR, exist_ok=True)

embedder = SentenceTransformer("all-MiniLM-L6-v2")
chroma_client = chromadb.PersistentClient(path=CHROMA_DIR)
collections = {}

def process_text_and_load(text: str):
    file_id = str(uuid.uuid4())
    
    # Smart chunking logic remains
    text_chunks = text.split('\n\n')
    MIN_CHUNK_LENGTH = 15
    meaningful_chunks = [
        chunk.strip().replace('\n', ' ') for chunk in text_chunks if len(chunk.strip()) >= MIN_CHUNK_LENGTH
    ]
    
    if not meaningful_chunks:
        raise ValueError("Content was too sparse to create meaningful chunks.")

    print(f"Created {len(meaningful_chunks)} chunks. Translating to English for embedding...")
    # All chunks must be in English to be stored in the vector database
    english_chunks = [translate_text(chunk, target_lang="en") for chunk in meaningful_chunks]

    collection = chroma_client.get_or_create_collection(name=file_id)
    embeddings = embedder.encode(english_chunks).tolist()
    
    collection.add(
        documents=english_chunks,
        embeddings=embeddings,
        ids=[str(uuid.uuid4()) for _ in english_chunks]
    )
    collections[file_id] = collection
    return file_id

def query_collection(file_id: str, query: str, top_k: int = 3):
    collection = collections.get(file_id) or chroma_client.get_collection(name=file_id)
    results = collection.query(query_texts=[query], n_results=top_k)
    return results["documents"][0]

def cleanup_file(file_id: str):
    # We no longer store the physical file, so we only need to delete the collection
    try:
        if file_id in collections:
            del collections[file_id]
        chroma_client.delete_collection(name=file_id)
    except Exception as e:
        print(f"Could not delete collection {file_id}: {e}")