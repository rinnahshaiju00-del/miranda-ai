
// ── MIRANDA AI ──
// Conversational intelligence interface

const orb = document.getElementById("orb");
const statusText = document.getElementById("status");
const instruction = document.getElementById("instruction");
const conversation = document.getElementById("conversation");

const micBtn = document.getElementById("mic-btn");
const stopBtn = document.getElementById("stop-btn");
const textForm = document.getElementById("text-form");
const textInput = document.getElementById("text-input");

let recognition;
let isListening = false;
let isBusy = false;
let responseId = 0;
let activeRequest = null;

const conversationHistory = [];


// ── EMOTIONAL STATES ──

function setState(state) {
    orb.classList.remove(
        "idle",
        "listening",
        "thinking",
        "speaking"
    );

    orb.classList.add(state);

    const states = {
        idle: {
            status: "Ready",
            instruction: "Here with you"
        },
        listening: {
            status: "Listening",
            instruction: "I'm listening..."
        },
        thinking: {
            status: "Thinking",
            instruction: "Gathering my thoughts..."
        },
        speaking: {
            status: "Speaking",
            instruction: "A little thought for you"
        }
    };

    statusText.textContent = states[state].status;
    instruction.textContent = states[state].instruction;
}


// ── CONVERSATION DISPLAY ──

function addMessage(message, sender) {
    const messageBox = document.createElement("div");

    messageBox.classList.add("message", sender);

    const label = document.createElement("small");

    label.textContent =
        sender === "bot" ? "MIRANDA" : "YOU";

    const text = document.createElement("p");

    text.textContent = message;

    messageBox.appendChild(label);
    messageBox.appendChild(text);

    conversation.appendChild(messageBox);

    conversation.scrollTop = conversation.scrollHeight;
}


// ── TEXT TO SPEECH ──

function browserSpeak(text, id) {
    if (!("speechSynthesis" in window)) {
        isBusy = false;
        setState("idle");
        return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = "en-GB";
    speech.rate = 0.92;
    speech.pitch = 1.08;
    speech.volume = 0.9;

    const voices = window.speechSynthesis.getVoices();

    const preferredVoice = voices.find(voice =>
        /Sonia|Libby|Samantha|Google UK English Female/i
            .test(voice.name)
    );

    if (preferredVoice) {
        speech.voice = preferredVoice;
    }

    speech.onstart = () => {
        if (id === responseId) {
            setState("speaking");
        }
    };

    speech.onend = () => {
        if (id === responseId) {
            isBusy = false;
            setState("idle");
        }
    };

    speech.onerror = () => {
        if (id === responseId) {
            isBusy = false;
            setState("idle");
        }
    };

    window.speechSynthesis.speak(speech);
}


// ── REAL AI RESPONSE ENGINE ──

async function generateResponse(message, signal) {

    const response = await fetch("/chat", {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            message: message,
            history: conversationHistory.slice(-12)
        }),

        signal: signal
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error || "AI request failed"
        );
    }

    return data.reply;
}


// ── PROCESS USER MESSAGES ──

async function handleMessage(message) {

    message = message.trim();

    if (!message || isBusy) return;

    isBusy = true;

    const id = ++responseId;

    const controller = new AbortController();

    activeRequest = controller;

    addMessage(message, "user");

    setState("thinking");

    try {

        const reply = await generateResponse(
            message,
            controller.signal
        );

        if (id !== responseId) return;

        // Store successful conversation turns

        conversationHistory.push({
            role: "user",
            text: message
        });

        conversationHistory.push({
            role: "model",
            text: reply
        });

        // Keep only the latest six exchanges

        if (conversationHistory.length > 12) {
            conversationHistory.splice(
                0,
                conversationHistory.length - 12
            );
        }

        addMessage(reply, "bot");

        speak(reply, id);

    } catch (error) {

        if (id !== responseId) return;

        if (error.name !== "AbortError") {

            addMessage(
                "My thoughts seem to have wandered. " +
                "Please try again in a moment.",
                "bot"
            );

            console.error(error);
        }

        isBusy = false;

        setState("idle");

    } finally {

        if (activeRequest === controller) {
            activeRequest = null;
        }
    }
}


// ── SPEECH RECOGNITION ──

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

if (SpeechRecognition) {

    recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {

        isListening = true;

        setState("listening");
    };

    recognition.onresult = event => {

        const transcript =
            event.results[0][0].transcript;

        isListening = false;

        handleMessage(transcript);
    };

    recognition.onend = () => {

        isListening = false;

        if (!isBusy) {
            setState("idle");
        }
    };

    recognition.onerror = event => {

        isListening = false;

        if (event.error === "aborted") return;

        if (!isBusy) {
            setState("idle");
        }

        instruction.textContent =
            "Microphone unavailable. Try typing instead.";

        console.error(
            "Speech recognition error:",
            event.error
        );
    };

} else {

    micBtn.disabled = true;
}


// ── MICROPHONE BUTTON ──

micBtn.addEventListener("click", () => {

    if (!recognition || isListening || isBusy) {
        return;
    }

    try {
        recognition.start();
    } catch (error) {
        console.error(error);
    }
});


// ── STOP BUTTON ──

stopBtn.addEventListener("click", () => {

    responseId++;

    if (activeRequest) {
        activeRequest.abort();
        activeRequest = null;
    }

    if (recognition) {
        recognition.abort();
    }

    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }

    isListening = false;
    isBusy = false;

    setState("idle");
});


// ── TEXT INPUT ──

textForm.addEventListener("submit", event => {

    event.preventDefault();

    const message = textInput.value.trim();

    if (!message || isBusy) return;

    if (recognition && isListening) {
        recognition.abort();
    }

    textInput.value = "";

    handleMessage(message);
});


// ── INITIALISE MIRANDA ──

setState("idle");

if (!SpeechRecognition) {
    instruction.textContent =
        "Voice input unavailable. You can still type.";
}

console.log("Miranda AI initialised.");


let currentAudio = null;

async function speak(text, id) {
    try {
        const response = await fetch("/speak", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ text })
        });

        if (!response.ok) {
            throw new Error("Voice generation failed");
        }

        const blob = await response.blob();

        if (id !== responseId) return;

        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        currentAudio = audio;

        audio.onplaying = () => {
            if (id === responseId) setState("speaking");
        };

        audio.onended = () => {
            URL.revokeObjectURL(url);
            if (currentAudio === audio) currentAudio = null;

            if (id === responseId) {
                isBusy = false;
                setState("idle");
            }
        };

        audio.onerror = () => {
            URL.revokeObjectURL(url);
            if (currentAudio === audio) currentAudio = null;
            if (id === responseId) browserSpeak(text, id);
        };

        try {
            await audio.play();
        } catch (error) {
            URL.revokeObjectURL(url);
            if (currentAudio === audio) currentAudio = null;
            throw error;
        }

    } catch (error) {
        console.error("ElevenLabs error:", error);

        if (id === responseId) {
            browserSpeak(text, id);
        }
    }
}

stopBtn.addEventListener("click", () => {
    if (currentAudio) {
        currentAudio.pause();
        URL.revokeObjectURL(currentAudio.src);
        currentAudio = null;
    }
});
