import React, { useState, useEffect } from "react";
import { signOut } from "firebase/auth";
import { auth, db } from "../firebase";
import { useNavigate } from "react-router-dom";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import "../styles/Dashboard.css";

const Dashboard = () => {
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const [savedConversations, setSavedConversations] = useState([]);

  // Fetch saved conversations from Firestore
  const fetchSavedConversations = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      const q = query(
        collection(db, "conversations"),
        where("userEmail", "==", user.email),
        orderBy("createdAt", "desc")
      );

      const querySnapshot = await getDocs(q);
      const convos = querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          title:
            data.title ||
            (data.messages?.[0]?.text
              ? data.messages[0].text.slice(0, 30) + "..."
              : "Untitled Conversation"),
          accuracy: data.accuracy || "N/A",
          createdAt: data.createdAt?.toDate
            ? data.createdAt.toDate().toLocaleString()
            : "Unknown Date",
          messages: data.messages || [],
        };
      });

      setSavedConversations(convos);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      alert("Failed to load conversations. Please try again.");
    }
  };

  useEffect(() => {
    fetchSavedConversations();
  }, []);

  // Logout handler
  const handleLogout = async () => {
    try {
      await signOut(auth);
      alert("Logged out successfully!");
      navigate("/login", { replace: true });
    } catch (error) {
      alert(error.message);
    }
  };

  // Navigation handlers
  const handleEditProfile = () => navigate("/edit-profile");
  const handleStartPractice = () => navigate("/language-select");

  // Navigate to conversation page
  const handleViewConversation = (conversation) => {
    navigate("/conversation", {
      state: {
        title: conversation.title,
        messages: conversation.messages,
        accuracy: conversation.accuracy,
        createdAt: conversation.createdAt,
      },
    });
  };

  return (
    <div className="dashboard-wrapper">
      {/* Navbar */}
      <header className="dashboard-header">
        <div className="logo-title">
          <img
            src="images/TalkTide logo.png"
            alt="TalkTide Logo"
            className="logo"
          />
          <span className="title">TalkTide</span>
        </div>

        <div className="profile-section">
          <div
            className="profile-svg"
            onClick={() => setShowDropdown(!showDropdown)}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              height="40px"
              viewBox="0 -960 960 960"
              width="40px"
              fill="#000000"
            >
              <path d="M234-276q51-39 114-61.5T480-360q69 0 132 22.5T726-276q35-41 54.5-93T800-480q0-133-93.5-226.5T480-800q-133 0-226.5 93.5T160-480q0 59 19.5 111t54.5 93Zm246-164q-59 0-99.5-40.5T340-580q0-59 40.5-99.5T480-720q59 0 99.5 40.5T620-580q0 59-40.5 99.5T480-440Z" />
            </svg>
          </div>

          {showDropdown && (
            <div className="dropdown-menu">
              <button onClick={handleEditProfile}>Edit Profile</button>
              <button onClick={handleLogout}>Logout</button>
            </div>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="dashboard-main">
        <h1>Welcome to TalkTide!</h1>
        <p>Learn languages faster and track your progress.</p>

        <button onClick={handleStartPractice} className="start-btn">
          Start Practice
        </button>

        {/* Saved conversations */}
        <div className="saved-conversations">
          <h2>💾 Saved Conversations</h2>
          {savedConversations.length === 0 ? (
            <p>No saved conversations yet.</p>
          ) : (
            savedConversations.map((conv) => (
              <div
                key={conv.id}
                className="conversation-card"
                onClick={() => handleViewConversation(conv)}
              >
                <p className="conversation-title">{conv.title}</p>
                <p className="conversation-date">{conv.createdAt}</p>
                <p className="conversation-accuracy">
                  Fluency: <strong>{conv.accuracy}%</strong>
                </p>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
