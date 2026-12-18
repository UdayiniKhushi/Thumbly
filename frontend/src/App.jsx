
import { useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";

import Workspace from "./pages/Workspace";
import PromptStudio from "./pages/PromptStudio";
import Login from "./pages/Login";

function ProtectedPage({ token, onLogout, children }) {
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      {children}

      <button
        onClick={onLogout}
        className="fixed bottom-5 right-5 z-50 rounded-xl border border-[#2a4052] bg-[#111f2c] px-4 py-2 text-sm font-medium text-slate-300 shadow-xl transition hover:border-cyan-400 hover:text-cyan-300"
      >
        Log out
      </button>
    </>
  );
}

function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem("thumbly_token")
  );

  const [prompt, setPrompt] = useState("");
  const [images, setImages] = useState([]);
  const [format, setFormat] = useState("youtube");
  const [generatedImages, setGeneratedImages] = useState([]);

  const [guidedAnswers, setGuidedAnswers] = useState({
    category: "",
    mood: "",
    theme: "",
    color: "",
    includeText: "",
    textStyle: "",
    thumbnailStyle: "",
    thumbnailText: "",
    additionalRequirements: "",
    thumbnailCount: "1",
  });

  const handleLogin = (accessToken) => {
    localStorage.setItem("thumbly_token", accessToken);
    setToken(accessToken);
  };

  const handleLogout = () => {
    localStorage.removeItem("thumbly_token");
    setToken(null);
    setGeneratedImages([]);
    setImages([]);
    setPrompt("");
  };

  return (
    <Routes>
      <Route
        path="/login"
        element={
          token ? (
            <Navigate to="/" replace />
          ) : (
            <Login onLogin={handleLogin} />
          )
        }
      />

      <Route
        path="/"
        element={
          <ProtectedPage token={token} onLogout={handleLogout}>
            <Workspace
              prompt={prompt}
              setPrompt={setPrompt}
              format={format}
              setFormat={setFormat}
              guidedAnswers={guidedAnswers}
              setGuidedAnswers={setGuidedAnswers}
              images={images}
              setImages={setImages}
              generatedImages={generatedImages}
              setGeneratedImages={setGeneratedImages}
            />
          </ProtectedPage>
        }
      />

      <Route
        path="/prompt-studio"
        element={
          <ProtectedPage token={token} onLogout={handleLogout}>
            <PromptStudio
              prompt={prompt}
              setPrompt={setPrompt}
              format={format}
              guidedAnswers={guidedAnswers}
              setGuidedAnswers={setGuidedAnswers}
            />
          </ProtectedPage>
        }
      />

      <Route
        path="*"
        element={<Navigate to={token ? "/" : "/login"} replace />}
      />
    </Routes>
  );
}

export default App;
