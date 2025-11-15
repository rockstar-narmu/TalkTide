import React, { useState } from "react";
import "../styles/LanguageSelect.css";
import { useNavigate } from "react-router-dom";

const LanguageSelect = () => {
  const navigate = useNavigate();
  const [fromLang, setFromLang] = useState("");
  const [toLang, setToLang] = useState("");

  // LANGUAGES object inside the same file
  const LANGUAGES = {
    1: { name: "English", stt: "en-US", tts: "en", ai: "English" },
    2: { name: "French", stt: "fr-FR", tts: "fr", ai: "French" },
    3: { name: "Spanish", stt: "es-ES", tts: "es", ai: "Spanish" },
    4: { name: "German", stt: "de-DE", tts: "de", ai: "German" },
    5: { name: "Italian", stt: "it-IT", tts: "it", ai: "Italian" },
    6: { name: "Portuguese", stt: "pt-PT", tts: "pt", ai: "Portuguese" },
    7: { name: "Dutch", stt: "nl-NL", tts: "nl", ai: "Dutch" },
  };

  const handleContinue = () => {
    if (!fromLang || !toLang) {
      alert("Please select both languages.");
      return;
    }
    // if (fromLang === toLang) {
    //   alert("From and To languages cannot be the same.");
    //   return;
    // }

    alert(
      `Start practicing ${LANGUAGES[fromLang].name} → ${LANGUAGES[toLang].name}`
    );

    navigate("/practice-session", {
      state: {
        from: LANGUAGES[fromLang],
        to: LANGUAGES[toLang],
      },
    });
  };

  return (
    <div className="language-wrapper">
      {/* Dashboard-style Header */}
      <header className="dashboard-header">
        <div className="logo-title">
          <img
            src="images/TalkTide logo.png"
            alt="TalkTide Logo"
            className="logo"
          />
          <span className="title">TalkTide</span>
        </div>
      </header>

      {/* Main Card */}
      <div className="language-card">
        <h1>Select Your Languages</h1>
        <p>Choose the language you know and the one you want to learn.</p>

        <label htmlFor="toLang">Practice Language</label>
        <select
          id="toLang"
          value={toLang}
          onChange={(e) => setToLang(e.target.value)}
        >
          <option value="">Select Language</option>
          {Object.keys(LANGUAGES).map((key) => (
            <option key={key} value={key}>
              {LANGUAGES[key].name}
            </option>
          ))}
        </select>
        <label htmlFor="fromLang">Feedback Language</label>
        <select
          id="fromLang"
          value={fromLang}
          onChange={(e) => setFromLang(e.target.value)}
        >
          <option value="">Select Language</option>
          {Object.keys(LANGUAGES).map((key) => (
            <option key={key} value={key}>
              {LANGUAGES[key].name}
            </option>
          ))}
        </select>

        <button className="start-btn" onClick={handleContinue}>
          Continue
        </button>
      </div>
    </div>
  );
};

export default LanguageSelect;
