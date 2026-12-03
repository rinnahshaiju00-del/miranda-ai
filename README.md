:::writing{variant="document" id="83172"}
# Miranda AI 

An interactive conversational AI voice assistant that combines generative AI, natural speech synthesis and an animated, nature-inspired interface.

## Features

- AI-powered contextual conversations
- Voice and text-based interaction
- Natural voice synthesis using ElevenLabs
- Animated character with listening, thinking and speaking states
- Short-term conversational memory
- Browser-based speech synthesis fallback
- Server-side API key management
- Responsive, nature-inspired user interface

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, Flask |
| Language Model | Google Gemini API |
| Speech Recognition | Web Speech API |
| Voice Generation | ElevenLabs API |

## Architecture

User Input → Speech Recognition → Flask Backend → Gemini API → ElevenLabs → Audio Playback

## Local Setup

1. Clone this repository.
2. Install dependencies using `pip install -r requirements.txt`.
3. Create a `.env` file containing your Gemini API key, ElevenLabs API key and ElevenLabs Voice ID.
4. Run `python app.py`.
5. Open `http://127.0.0.1:5000` in Google Chrome.

## Current Limitations

- Requires an internet connection and valid API credentials.
- Response latency depends on external AI services.
- Conversation history is temporary.
- Currently a browser-based prototype rather than a telephony application.

## Future Improvements

- Streaming audio for reduced response latency
- Persistent conversational memory
- Multilingual voice interaction
- Telephony and voice API integration

## Developer

Rinnah Shaiju

Built as an independent exploration of conversational AI, voice technology and human-centred interface design.
:::
