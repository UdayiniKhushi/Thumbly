
import { useState } from "react";
import { Routes, Route } from "react-router-dom";
import Workspace from "./pages/Workspace";
import PromptStudio from "./pages/PromptStudio";

function App() {
  const [prompt, setPrompt] = useState("");
  const [images, setImages] = useState([]);
  const [format, setFormat] = useState("youtube");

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

  return (
    <Routes>
      <Route
        path="/"
        element={
          <Workspace
            prompt={prompt}
            setPrompt={setPrompt}
            format={format}
            setFormat={setFormat}
            guidedAnswers={guidedAnswers}
            images={images}
            setImages={setImages}
          />
        }
      />

      <Route
        path="/prompt-studio"
        element={
          <PromptStudio
            prompt={prompt}
            setPrompt={setPrompt}
            format={format}
            guidedAnswers={guidedAnswers}
            setGuidedAnswers={setGuidedAnswers}
          />
        }
      />
    </Routes>
  );
}

export default App;
