from fastapi import FastAPI, File, Form, UploadFile, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import os
import uuid
from file_loader import process_text_and_load, cleanup_file
from utils import translate_text
from rag_logic import generate_answer

app = FastAPI(title="Chat with your PDF API")

cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "*").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/process_text", summary="Process extracted text and load into ChromaDB")
async def process_text(payload: dict = Body(...)):
    text = payload.get("text")
    filename = payload.get("filename", "uploaded_file")
    if not text:
        return JSONResponse(content={"error": "No text provided"}, status_code=400)
    
    try:
        file_id = process_text_and_load(text)
        return {"file_id": file_id, "filename": filename}
    except Exception as e:
        return JSONResponse(content={"error": f"Failed to process text: {str(e)}"}, status_code=500)

@app.post("/ask", summary="Ask a question about a document")
async def ask(
    file_id: str = Form(...),
    query: str = Form(...),
    target_lang: str = Form("en")
):
    try:
        # The user's query is always in English per the logic
        english_query = query
        english_answer = generate_answer(file_id, english_query)

        # Translate the final answer if a different language is requested
        final_answer = english_answer
        if target_lang != "en":
            final_answer = translate_text(english_answer, target_lang=target_lang)

        return JSONResponse(content={"answer": final_answer})
    except Exception as e:
        return JSONResponse(content={"error": str(e)}, status_code=500)

@app.post("/cleanup", summary="Clean up resources for a file")
async def cleanup(file_id: str = Form(...)):
    try:
        cleanup_file(file_id)
        return {"status": "deleted", "file_id": file_id}
    except Exception as e:
        return JSONResponse(content={"status": "error", "detail": str(e)}, status_code=404)
