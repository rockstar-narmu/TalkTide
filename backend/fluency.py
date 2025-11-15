import speech_recognition as sr
from gtts import gTTS
import os
import requests
import json
import uuid
import playsound
import torch
import torch.nn.functional as F
from transformers import Wav2Vec2Processor, Wav2Vec2Model
import librosa

# Initialize recognizer
recognizer = sr.Recognizer()

# Language mapping
LANGUAGES = {
    "1": {"name": "English", "stt": "en-US", "tts": "en", "ai": "English"},
    "2": {"name": "French", "stt": "fr-FR", "tts": "fr", "ai": "French"},
    "3": {"name": "Spanish", "stt": "es-ES", "tts": "es", "ai": "Spanish"},
    "4": {"name": "German", "stt": "de-DE", "tts": "de", "ai": "German"},
    "5": {"name": "Italian", "stt": "it-IT", "tts": "it", "ai": "Italian"},
    "6": {"name": "Portuguese", "stt": "pt-PT", "tts": "pt", "ai": "Portuguese"},
    "7": {"name": "Dutch", "stt": "nl-NL", "tts": "nl", "ai": "Dutch"},
}

# Cache for loaded models
model_cache = {}

def load_wav2vec2_model(lang_name):
    """Load or get from cache the Wav2Vec2 model for the given language."""
    if lang_name in model_cache:
        return model_cache[lang_name]

    MODEL_MAP = {
        "English": "facebook/wav2vec2-base-960h",
        "French": "facebook/wav2vec2-large-xlsr-53-french",
        "Spanish": "facebook/wav2vec2-large-xlsr-53-spanish",
        "German": "facebook/wav2vec2-large-xlsr-53-german",
        "Italian": "facebook/wav2vec2-large-xlsr-53-italian",
        "Portuguese": "facebook/wav2vec2-large-xlsr-53-portuguese",
        "Dutch": "facebook/wav2vec2-large-xlsr-53-dutch",
    }
    model_name = MODEL_MAP.get(lang_name, "facebook/wav2vec2-large-xlsr-53")  # multilingual as fallback

    print(f"🎧 Loading Wav2Vec2 model: {model_name}")
    processor = Wav2Vec2Processor.from_pretrained(model_name)
    model = Wav2Vec2Model.from_pretrained(model_name)
    model_cache[lang_name] = (processor, model)
    return processor, model

def speak_text(text, lang_code="en"):
    try:
        filename = f"tts_{uuid.uuid4().hex}.mp3"
        tts = gTTS(text=text, lang=lang_code)
        tts.save(filename)
        playsound.playsound(filename)
    except Exception as e:
        print(f"⚠️ TTS Error: {e}")
        print(text)
    finally:
        if os.path.exists(filename):
            os.remove(filename)

def get_ai_response(prompt, lang_name):
    url = "http://localhost:11434/api/generate"
    full_prompt = (
        f"You are a helpful AI that ONLY replies in {lang_name}. "
        f"Never use English, never provide translations, and never switch languages. "
        f"Keep responses short, natural, and conversational with 1-3 sentences.\n\n"
        f"User: {prompt}\nAI:"
    )
    payload = {"model": "mistral", "prompt": full_prompt}
    response = requests.post(url, json=payload, stream=True)
    full_response = ""
    for line in response.iter_lines():
        if line:
            data = json.loads(line.decode("utf-8"))
            if "response" in data:
                full_response += data["response"]
            if data.get("done", False):
                break
    return full_response.strip()

def get_feedback(ai_sentence, user_sentence, feedback_lang):
    url = "http://localhost:11434/api/generate"
    prompt = (
        f"You are a language tutor. The AI asked: '{ai_sentence}'\n"
        f"The user replied: '{user_sentence}'\n"
        f"Check ONLY the user's reply for grammar, sentence structure, and relevance to the AI's question. "
        f"Give a short corrected version or feedback in {feedback_lang} only. "
        f"⚠️ Do NOT repeat the AI's sentence or the user's original sentence. "
        f"Give ONLY the feedback, in 1-3 sentences max.\nAI:"
    )
    payload = {"model": "mistral", "prompt": prompt}
    response = requests.post(url, json=payload, stream=True)
    feedback = ""
    for line in response.iter_lines():
        if line:
            data = json.loads(line.decode("utf-8"))
            if "response" in data:
                feedback += data["response"]
            if data.get("done", False):
                break
    return feedback.strip()

def get_audio_embedding(audio_path, processor, model):
    speech, sr = librosa.load(audio_path, sr=16000)
    input_values = processor(speech, sampling_rate=sr, return_tensors="pt").input_values
    with torch.no_grad():
        outputs = model(input_values)
        embedding = outputs.last_hidden_state.mean(dim=1)
    return embedding

def pronunciation_score(user_audio_path, reference_audio_path, processor, model):
    user_emb = get_audio_embedding(user_audio_path, processor, model)
    ref_emb = get_audio_embedding(reference_audio_path, processor, model)
    similarity = F.cosine_similarity(user_emb, ref_emb).item()
    score = max(0, min(100, (similarity + 1) / 2 * 100))  # normalize similarity into [0,100]
    return score

def chat():
    print("🌍 Choose your practice language:")
    for key, val in LANGUAGES.items():
        print(f"{key}. {val['name']}")
    practice_choice = input(f"Enter number (1-{len(LANGUAGES)}): ").strip()
    if practice_choice not in LANGUAGES:
        practice_choice = "1"
    practice_lang = LANGUAGES[practice_choice]
    print(f"✅ Practice language: {practice_lang['name']}")

    print("\n🌟 Choose feedback language:")
    for key, val in LANGUAGES.items():
        print(f"{key}. {val['name']}")
    feedback_choice = input(f"Enter number (1-{len(LANGUAGES)}): ").strip()
    if feedback_choice not in LANGUAGES:
        feedback_choice = "1"
    feedback_lang = LANGUAGES[feedback_choice]
    print(f"✅ Feedback language: {feedback_lang['name']}")

    # Load correct Wav2Vec2 model
    processor, model = load_wav2vec2_model(practice_lang["ai"])

    print("\nType 'start' to begin or 'quit' to exit.")
    ai_sentence = {"English": "Hello, how are you?"}.get(practice_lang["ai"], "Hello, how are you?")
    print(f"🤖 AI ({practice_lang['name']}): {ai_sentence}")
    speak_text(ai_sentence, practice_lang["tts"])

    while True:
        choice = input("Your choice (start/quit): ").strip().lower()
        if choice == "quit":
            print("Exiting chat. Goodbye ❤️")
            break
        elif choice == "start":
            try:
                user_audio_file = f"user_{uuid.uuid4().hex}.wav"
                with sr.Microphone() as source:
                    print("🎤 Listening...")
                    audio = recognizer.listen(source)
                    with open(user_audio_file, "wb") as f:
                        f.write(audio.get_wav_data())

                user_input = recognizer.recognize_google(audio, language=practice_lang["stt"])
                print(f"🧑 You said: {user_input}")

                reference_audio_file = f"ai_ref_{uuid.uuid4().hex}.wav"
                tts = gTTS(text=ai_sentence, lang=practice_lang["tts"])
                tts.save(reference_audio_file)

                score = pronunciation_score(user_audio_file, reference_audio_file, processor, model)
                print(f"🎯 Pronunciation Score: {score:.1f}/100")

                feedback = get_feedback(ai_sentence, user_input, feedback_lang["ai"])
                print(f"📝 Feedback ({feedback_lang['name']}): {feedback}")
                speak_text(feedback, feedback_lang["tts"])

                ai_sentence = get_ai_response(user_input, practice_lang["ai"])
                print(f"🤖 AI ({practice_lang['name']}): {ai_sentence}")
                speak_text(ai_sentence, practice_lang["tts"])

                os.remove(user_audio_file)
                os.remove(reference_audio_file)

            except sr.UnknownValueError:
                print("❌ Could not understand your speech.")
            except sr.RequestError as e:
                print(f"⚠️ Speech recognition error: {e}")
        else:
            print("Please type 'start' or 'quit'.")

if __name__ == "__main__":
    chat()
