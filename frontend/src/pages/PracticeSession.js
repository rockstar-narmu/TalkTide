import React, { useState, useEffect, useRef } from "react";
import "../styles/PracticeSession.css";
import { useLocation, useNavigate } from "react-router-dom";

const PracticeSession = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { from, to } = location.state || {}; // from = feedback language, to = practice language

  const greetings = {
    English: "Hello!",
    French: "Bonjour!",
    Spanish: "¡Hola!",
    German: "Hallo!",
    Italian: "Ciao!",
    Portuguese: "Olá!",
    Dutch: "Hallo!",
  };

  const [messages, setMessages] = useState([
    {
      sender: "assistant",
      text: `${greetings[to?.name] || "Hello!"}.`,
    },
  ]);

  const [userInput, setUserInput] = useState("");
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const recognitionRef = useRef(null);
  const lastMessageRef = useRef(null);

  // Auto-scroll
  useEffect(() => {
    if (lastMessageRef.current)
      lastMessageRef.current.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Speech recognition (STT → practice language)
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("Speech Recognition API not supported in this browser");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = to?.stt || "en-US"; // practice language for recognition
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      handleSend(transcript);
      //setUserInput(transcript);
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setListening(false);
    };

    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
  }, [to]);

  // Text-to-speech
  const speakMessage = (text, lang = "en-US") => {
    if (!window.speechSynthesis) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    window.speechSynthesis.speak(utterance);
  };

  const calculateAccuracy = () => {
    if (messages.length === 0) return 0;
    const feedbackCount = messages.filter(
      (msg) => msg.sender === "feedback"
    ).length;
    const totalCount = messages.length;
    return Math.round(((totalCount - feedbackCount) / totalCount) * 100);
  };

  // Handle sending messages
  const handleSend = async (msg) => {
    if (!msg.trim()) return;

    const userMsg = { sender: "user", text: msg };
    setMessages((prev) => [...prev, userMsg]);
    setUserInput("");
    setThinking(true);

    try {
      // AI response (Practice language)
      const chatRes = await fetch("http://localhost:5000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, toLang: to?.name || "English" }),
      });
      const chatData = await chatRes.json();
      const aiMsg = { sender: "assistant", text: chatData.reply };
      setMessages((prev) => [...prev, aiMsg]);
      speakMessage(chatData.reply, to?.tts); // speak in practice language

      const feedbackRes = await fetch("http://localhost:5000/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userSentence: msg,
          aiSentence: aiMsg.text, // ✅ include the AI's question for context
          fromLang: from?.name || "English", // feedback language
          toLang: to?.name || "English", // practice language
        }),
      });
      const feedbackData = await feedbackRes.json();
      const feedbackMsg = {
        sender: "feedback",
        text: `📝 Feedback (${from?.name || "English"}): ${
          feedbackData.feedback
        }`,
      };
      setMessages((prev) => [...prev, feedbackMsg]);
      speakMessage(feedbackData.feedback, from?.tts); // speak in feedback language
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          sender: "assistant",
          text: "⚠️ Error contacting AI/Feedback server.",
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const handleMic = () => {
    if (!recognitionRef.current) return;
    try {
      listening
        ? recognitionRef.current.stop()
        : recognitionRef.current.start();
    } catch (err) {
      console.error(err);
    }
  };

  // const handleMic = () => {
  //   if (!recognitionRef.current) return;
  //   try {
  //     if (listening) {
  //       recognitionRef.current.stop();
  //       setListening(false);
  //     } else {
  //       recognitionRef.current.start();
  //       setListening(true);
  //     }
  //   } catch (err) {
  //     console.error(err);
  //   }
  // };

  const handleEndSession = () => {
    const accuracy = calculateAccuracy();
    const feedbackMsgs = messages.filter((msg) => msg.sender === "feedback");
    navigate("/feedback", {
      state: { messages: feedbackMsgs, accuracy },
    });
  };

  return (
    <div className="practice-container">
      <div className="logo-container">
        <img
          src="images/TalkTide logo.png"
          alt="TalkTide Logo"
          className="logo-img"
        />
        <span className="title">TalkTide</span>
      </div>

      <div className="chat-box">
        <div className="messages-container">
          {messages.map((msg, i) => {
            const isLast = i === messages.length - 1;
            return (
              <div
                key={i}
                ref={isLast ? lastMessageRef : null}
                className={`message ${
                  msg.sender === "user"
                    ? "user"
                    : msg.sender === "assistant"
                    ? "assistant"
                    : "feedback"
                }`}
              >
                {msg.text}
                {msg.sender !== "user" && !msg.text.startsWith("⚠️") && (
                  <button
                    className="speaker-btn"
                    onClick={() =>
                      speakMessage(
                        msg.text,
                        msg.sender === "feedback" ? from?.tts : to?.tts
                      )
                    }
                  >
                    🔊
                  </button>
                )}
              </div>
            );
          })}

          {thinking && (
            <div className="message assistant thinking">
              Thinking<span className="dots">...</span>
            </div>
          )}
        </div>

        {/* Input Section */}
        <div className="input-section">
          <input
            type="text"
            className="chat-input"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="Type or speak something..."
            onKeyDown={(e) => e.key === "Enter" && handleSend(userInput)}
          />
          <button className="send-btn" onClick={() => handleSend(userInput)}>
            Send
          </button>
          <button
            className={`mic-btn ${listening ? "listening" : ""}`}
            onClick={handleMic}
          >
            {listening ? "🛑 Stop" : "🎤 Speak"}
          </button>
        </div>
      </div>

      <button className="end-btn" onClick={handleEndSession}>
        🏁 End Session
      </button>
    </div>
  );
};

export default PracticeSession;
