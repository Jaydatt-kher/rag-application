from file_loader import query_collection
from utils import generate_answer_with_gemini

def generate_answer(file_id: str, english_question: str) -> str:
    context_docs = query_collection(file_id, english_question)
    context = "\n".join(context_docs)

    # --- FINAL, POLISHED PROMPT ---
    prompt = (
        "You are a helpful and insightful assistant. Based ONLY on the context provided below, "
        "answer the user's question. Your tone should be professional and clear, like the Google Gemini assistant.\n\n"
        "**CRITICAL FORMATTING INSTRUCTIONS:**\n"
        "1. Use Markdown for all formatting.\n"
        "2. Use headings (`## Title`), bold (`**text**`), and bullet points (`* item`) to structure the information logically and improve readability.\n"
        "3. **Ensure each bullet point starts on a new line.** This is essential.\n"
        "4. Keep sentences concise and easy to understand.\n"
        "5. If the context does not contain the answer, state clearly: 'The provided document does not contain information on this topic.' Do not use external knowledge.\n\n"
        f"--- CONTEXT ---\n{context}\n\n"
        f"--- QUESTION ---\n{english_question}\n\n"
        "--- ANSWER ---\n"
    )
    
    answer = generate_answer_with_gemini(prompt)
    return answer.strip()