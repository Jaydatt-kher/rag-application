import os
import requests
from dotenv import load_dotenv
# --- Import the Google Cloud Translate library ---
from google.cloud import translate_v2 as translate

load_dotenv()

# --- Initialize the Google Translate Client ---
translate_client = translate.Client()
GEMINI_API_URL = os.getenv("GEMINI_API_URL")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

def translate_text(text: str, target_lang: str):
    """
    Translates text using the official Google Cloud Translation API.
    """
    if not isinstance(text, str) or not text.strip():
        return ""
    
    # --- USAGE TRACKING ---
    # Print the number of characters before sending them to the API.
    char_count = len(text)
    print(f"[TRANSLATION USAGE] Sending {char_count} characters to be translated to '{target_lang}'...")
    
    try:
        result = translate_client.translate(text, target_language=target_lang)
        return result['translatedText']
    except Exception as e:
        print(f"CRITICAL: Google Translation API failed. Stopping operation. Error: {e}")
        raise e

# The Gemini function remains unchanged.
def generate_answer_with_gemini(prompt: str):
    if not GEMINI_API_KEY:
        return "Error: GEMINI_API_KEY is not set in the .env file."
    
    payload = {"contents": [{"parts": [{"text": prompt}]}]}
    headers = {"x-goog-api-key": GEMINI_API_KEY}

    try:
        res = requests.post(GEMINI_API_URL, json=payload, headers=headers, timeout=120)
        res.raise_for_status()
        data = res.json()
        return data["candidates"][0]["content"]["parts"][0]["text"]
    except Exception as e:
        print(f"Error calling or parsing Gemini API: {e}")
        return "Sorry, I could not generate an answer."
