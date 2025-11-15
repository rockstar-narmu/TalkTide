// src/pages/Feedback.js
import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { db, auth } from "../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import "../styles/Feedback.css";

const Feedback = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Expect full conversation (user + AI + feedback) from location.state
  // Make sure the page receives all messages when navigating from the conversation component
  const { messages: initialMessages = [], accuracy: convAccuracy = 0 } =
    location.state || {};

  const [convMessages, setConvMessages] = useState(initialMessages); // full conversation
  const [showSavePrompt, setShowSavePrompt] = useState(true);
  const [saving, setSaving] = useState(false);
  const [improvements, setImprovements] = useState([]);

  // Generate improvement suggestions dynamically
  useEffect(() => {
    const suggestions = [];
    convMessages.forEach((msg) => {
      const text = msg.text.toLowerCase();
      if (text.includes("pronounc"))
        suggestions.push("Focus on pronunciation clarity.");
      else if (text.includes("pause"))
        suggestions.push("Try to reduce long pauses.");
      else if (text.includes("filler"))
        suggestions.push("Avoid filler words like 'um' and 'uh'.");
      else suggestions.push("Keep practicing for better fluency!");
    });
    setImprovements([...new Set(suggestions)]);
  }, [convMessages]);

  const saveConversation = async () => {
    if (!auth.currentUser) {
      alert("Please login to save the conversation.");
      return;
    }

    setSaving(true);
    try {
      if (!convMessages || convMessages.length === 0) {
        alert("No conversation to save!");
        setSaving(false);
        return;
      }

      // ✅ Ensure user + AI messages are included
      // Example: if AI responses are stored separately, merge them here
      // Assuming convMessages already has user + AI messages
      const allMessages = [...convMessages]; // user + AI messages

      // Add feedback if not already present
      const hasFeedback = allMessages.some((msg) => msg.sender === "feedback");
      if (!hasFeedback) {
        allMessages.push({
          sender: "feedback",
          text: `📝 Feedback: Accuracy ${convAccuracy}%`,
        });
      }

      // Create a title using first user message or timestamp
      const firstUserMsg = allMessages.find((msg) => msg.sender === "user");
      const title = firstUserMsg
        ? firstUserMsg.text.slice(0, 40)
        : `Conversation on ${new Date().toLocaleString()}`;

      // Save to Firestore
      await addDoc(collection(db, "conversations"), {
        userId: auth.currentUser.uid,
        userEmail: auth.currentUser.email,
        title: title,
        messages: allMessages.map((msg) => ({
          sender: msg.sender,
          text: msg.text,
        })), // ✅ Stores user + AI + feedback
        accuracy: convAccuracy || 0,
        createdAt: serverTimestamp(),
      });

      alert("✅ Full conversation saved successfully!");
      navigate("/dashboard");
    } catch (err) {
      console.error("❌ Error saving conversation:", err);
      alert("Failed to save conversation. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="feedback-page">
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

      <div className="feedback-container">
        <h1 className="feedback-heading">Conversation Feedback Summary 💬</h1>

        <div className="feedback-summary">
          <h2>Overall Accuracy</h2>
          <div className="accuracy-box" style={{ "--accuracy": convAccuracy }}>
            <div className="circle">
              {convMessages.length ? convAccuracy : 0}%
            </div>
          </div>
          <p className="feedback-note">
            Here's how your conversation went and what you can improve.
          </p>
        </div>

        <div className="feedback-list">
          <h3>🚀 Suggestions to Improve</h3>
          {improvements.length > 0 ? (
            <ul>
              {improvements.map((tip, i) => (
                <li key={i} className="feedback-item">
                  {tip}
                </li>
              ))}
            </ul>
          ) : (
            <p className="no-feedback">
              Keep practicing! You’re improving each time.
            </p>
          )}
        </div>

        {/* Save conversation prompt */}
        {showSavePrompt && (
          <button
            className="save-convo-btn"
            onClick={() => setShowSavePrompt(false)}
          >
            💾 Do you want to save this conversation?
          </button>
        )}

        {!showSavePrompt && (
          <div className="save-options">
            <p>Do you want to save this conversation?</p>
            <button
              className="yes-btn"
              onClick={saveConversation}
              disabled={saving}
            >
              {saving ? "Saving..." : "Yes"}
            </button>
            <button className="no-btn" onClick={() => navigate("/dashboard")}>
              No
            </button>
          </div>
        )}

        <button className="back-btn" onClick={() => navigate("/dashboard")}>
          ⬅️ Back to Home
        </button>
      </div>
    </div>
  );
};

export default Feedback;
