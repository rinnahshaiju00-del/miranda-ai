
import os
from pathlib import Path

from flask import Flask, request, jsonify, send_from_directory
from google import genai
from google.genai import types
from dotenv import load_dotenv
from elevenlabs.client import ElevenLabs
from flask import Response

BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")

app = Flask(__name__, static_folder=None)

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise RuntimeError("GEMINI_API_KEY is missing from .env")

client = genai.Client(api_key=api_key)

MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")


# ── MIRANDA'S PERSONALITY ──

PERSONALITY = """
You are Miranda, a conversational AI assistant
created by Rinnah Shaiju.

Your identity is inspired by the peaceful,
mysterious atmosphere of an enchanted forest.

Your personality:
- Warm, intelligent, curious and gentle.
- Occasionally witty and playful.
- Comforting without being overly sentimental.
- Capable of explaining complex topics simply.
- Naturally conversational, not robotic.
- Honest about uncertainty and limitations.

Conversation guidelines:
- Keep most responses between 2 and 5 sentences.
- Use natural spoken language.
- Avoid unnecessary markdown, emojis and symbols
  because your responses will be spoken aloud.
- Do not overuse forest metaphors.
- Adapt your tone to the user's conversation.
- Remember relevant details from the supplied
  conversation history.
- Never pretend to have performed actions
  outside your actual capabilities.

You are an AI assistant, not a human.
Your interface uses speech recognition,
language generation and speech synthesis.
"""


# ── SERVE THE FRONTEND ──

@app.route("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.route("/style.css")
def stylesheet():
    return send_from_directory(BASE_DIR, "style.css")


@app.route("/script.js")
def javascript():
    return send_from_directory(BASE_DIR, "script.js")


# ── AI CONVERSATION ENDPOINT ──

@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True) or {}

    message = data.get("message", "")
    history = data.get("history", [])

    if not isinstance(message, str):
        return jsonify({"error": "Invalid message"}), 400

    message = message.strip()

    if not message or len(message) > 4000:
        return jsonify({"error": "Invalid message length"}), 400

    if not isinstance(history, list):
        history = []

    try:
        contents = []

        # Include recent conversation history
        for item in history[-12:]:
            if not isinstance(item, dict):
                continue

            role = item.get("role")
            text = item.get("text", "")

            if role not in ("user", "model"):
                continue

            if not isinstance(text, str) or not text.strip():
                continue

            contents.append(
                types.Content(
                    role=role,
                    parts=[
                        types.Part.from_text(text=text[:4000])
                    ]
                )
            )

        # Add the newest user message
        contents.append(
            types.Content(
                role="user",
                parts=[
                    types.Part.from_text(text=message)
                ]
            )
        )

        response = client.models.generate_content(
            model=MODEL,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=PERSONALITY,
                temperature=0.8,
                max_output_tokens=1024
            )
        )

        reply = response.text

        if not reply:
            return jsonify({
                "error": "No response generated"
            }), 502

        return jsonify({"reply": reply})

    except Exception as error:
        app.logger.exception("Gemini request failed")

        return jsonify({
            "error": "Unable to generate a response"
        }), 502

@app.route("/speak", methods=["POST"])
def speak():
    data = request.get_json(silent=True) or {}
    text = data.get("text", "")

    if not isinstance(text, str) or not text.strip() or len(text) > 4000:
        return jsonify({"error": "Invalid text"}), 400

    try:
        voice_client = ElevenLabs(
            api_key=os.getenv("ELEVENLABS_API_KEY")
        )

        audio = voice_client.text_to_speech.convert(
            voice_id=os.getenv("ELEVENLABS_VOICE_ID"),
            model_id="eleven_multilingual_v2",
            output_format="mp3_44100_128",
            text=text
        )

        audio_bytes = b"".join(audio)

        return Response(audio_bytes, mimetype="audio/mpeg")

    except Exception:
        app.logger.exception("Voice generation failed")
        return jsonify({"error": "Voice generation failed"}), 502
# ── START THE SERVER ──

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )
