import { authFetch } from "../api";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  WandSparkles,
  Sparkles,
  Check,
  Save,
} from "lucide-react";

const formats = {
  youtube: { name: "YouTube", size: "1280 × 720" },
  reels: { name: "Reels / Shorts", size: "1080 × 1920" },
  square: { name: "Square", size: "1080 × 1080" },
};

function PromptStudio({
  prompt,
  setPrompt,
  format,
  guidedAnswers,
  setGuidedAnswers,
}) {
  const navigate = useNavigate();
  const [mode, setMode] = useState("quick");
  const [notice, setNotice] = useState("");
  const [isEnhancing, setIsEnhancing] = useState(false);

  const selectedFormat = formats[format] || formats.youtube;

  const updateAnswer = (field, value) => {
    setGuidedAnswers((previous) => ({
      ...previous,
      [field]: value,
    }));
    setNotice("");
  };

  
const handleQuickEnhance = async () => {
      if (!prompt.trim()) {
        setNotice("Please enter your thumbnail idea first.");
        return;
      }

      try {
        setIsEnhancing(true);
        setNotice("AI is enhancing your prompt...");

        const response = await authFetch("/api/enhance-prompt", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            prompt: prompt.trim(),
            format_name: selectedFormat.name,
            format_size: selectedFormat.size,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail || "Could not enhance your prompt."
          );
        }

        if (!data.enhanced_prompt) {
          throw new Error("AI returned an empty prompt.");
        }

        setPrompt(data.enhanced_prompt);
        setNotice("Your prompt has been enhanced successfully!");

      } catch (error) {
        console.error("Quick enhancement error:", error);

        setNotice(
          error.message || "Something went wrong. Please try again."
        );

      } finally {
        setIsEnhancing(false);
      }
    };

  const handleBuildPrompt = () => {
    const {
      category,
      mood,
      theme,
      color,
      includeText,
      textStyle,
      thumbnailStyle,
      thumbnailText,
      additionalRequirements,
      thumbnailCount,
    } = guidedAnswers;

    if (
      !category ||
      !mood ||
      !theme ||
      !color ||
      !includeText ||
      !thumbnailStyle
    ) {
      setNotice("Please complete all required questions.");
      return;
    }

    if (
      includeText === "Yes" &&
      (!thumbnailText.trim() || !textStyle)
    ) {
      setNotice("Enter your thumbnail text and choose a text style.");
      return;
    }

    const generatedPrompt = `Create ${thumbnailCount} ${selectedFormat.name} thumbnail variation(s) (${selectedFormat.size}).

Content category: ${category}
Mood: ${mood}
Visual theme: ${theme}
Primary colour: ${color}
Thumbnail style: ${thumbnailStyle}
Include text: ${includeText}
${includeText === "Yes" ? `Text to display: ${thumbnailText}\nText style: ${textStyle}` : ""}
Additional requirements: ${additionalRequirements.trim() || "None"}

Create a professional, visually engaging thumbnail with a clear focal point, strong composition, good contrast and platform-appropriate visual hierarchy.`;

    setPrompt(generatedPrompt);
    setNotice("Your guided prompt has been created!");
  };

  const handleSave = () => {
    if (!prompt.trim()) {
      setNotice("Create or enter a prompt before returning.");
      return;
    }

    navigate("/");
  };

  const options = (field, values) => (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {values.map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => updateAnswer(field, value)}
          className={`rounded-lg border px-3 py-2 text-sm transition ${
            guidedAnswers[field] === value
              ? "border-cyan-400 bg-cyan-400/10 text-cyan-300"
              : "border-white/10 bg-[#111f2c] text-gray-400 hover:border-cyan-400/50"
          }`}
        >
          {value}
        </button>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090b10] text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <div>
            <p className="text-xl font-bold">
              Thumbly<span className="text-cyan-400">.</span>
            </p>
            <p className="text-xs text-gray-500">Prompt Studio</p>
          </div>

          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white"
          >
            <ArrowLeft size={16} />
            Workspace
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-5 py-8">
        <div>
          <span className="text-sm font-medium text-cyan-400">
            PROMPT BUILDER
          </span>
          <h1 className="mt-2 text-3xl font-bold">
            Shape your <span className="text-cyan-400">vision.</span>
          </h1>
          <p className="mt-2 text-sm text-gray-400">
            Enhance an existing idea or build a detailed prompt step by step.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#11141b] p-5">
          <div className="mb-4 flex flex-wrap gap-2">
            <button
              onClick={() => {
                setMode("quick");
                setNotice("");
              }}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm ${
                mode === "quick"
                  ? "bg-cyan-400/15 text-cyan-300"
                  : "bg-white/5 text-gray-400"
              }`}
            >
              <WandSparkles size={16} />
              Quick Enhance
            </button>

            <button
              onClick={() => {
                setMode("guided");
                setNotice("");
              }}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm ${
                mode === "guided"
                  ? "bg-cyan-400/15 text-cyan-300"
                  : "bg-white/5 text-gray-400"
              }`}
            >
              <Sparkles size={16} />
              Guided Enhancement
            </button>
          </div>

          {mode === "quick" ? (
            <div className="space-y-4">
              <h2 className="font-semibold">Quick Prompt Enhancement</h2>
              <p className="text-sm text-gray-400">
                Describe your idea. Thumbly will structure it into a more
                detailed thumbnail prompt.
              </p>

              <textarea
                value={prompt}
                onChange={(event) => {
                  setPrompt(event.target.value);
                  setNotice("");
                }}
                rows={8}
                maxLength={3000}
                placeholder="Example: A thumbnail about learning Python in 30 days..."
                className="w-full rounded-xl border border-white/10 bg-[#080f18] p-4 text-sm text-white outline-none placeholder:text-gray-600 focus:border-cyan-400"
              />

              <div className="flex justify-between text-xs text-gray-500">
                <span>Selected format: {selectedFormat.name}</span>
                <span>{prompt.length}/3000</span>
              </div>

              <button
                onClick={handleQuickEnhance}
                disabled={!prompt.trim() || isEnhancing}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-3 font-semibold text-black hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <WandSparkles size={17} />
                Enhance Prompt
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h2 className="font-semibold">Guided Prompt Builder</h2>
                <p className="mt-1 text-sm text-gray-400">
                  Answer these questions to build your thumbnail prompt.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-300">
                  1. Content category *
                </label>
                {options("category", [
                  "Tech", "Gaming", "Vlog", "Tutorial", "Entertainment", "News",
                ])}
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-300">2. Mood *</label>
                {options("mood", [
                  "Excited", "Serious", "Fun", "Professional", "Mysterious", "Energetic",
                ])}
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-300">3. Visual theme *</label>
                {options("theme", [
                  "Bright", "Dark", "Colorful", "Minimalist", "Gradient", "Neon",
                ])}
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-300">4. Primary colour *</label>
                {options("color", [
                  "Red", "Blue", "Green", "Purple", "Orange", "Yellow", "Pink", "Cyan",
                ])}
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-300">
                  5. Include text in the thumbnail? *
                </label>
                {options("includeText", ["Yes", "No"])}
              </div>

              {guidedAnswers.includeText === "Yes" && (
                <>
                  <div className="space-y-2">
                    <label className="text-sm text-gray-300">
                      Text to display *
                    </label>
                    <input
                      value={guidedAnswers.thumbnailText}
                      maxLength={60}
                      onChange={(event) =>
                        updateAnswer("thumbnailText", event.target.value)
                      }
                      placeholder="e.g. PYTHON IN 30 DAYS"
                      className="w-full rounded-lg border border-white/10 bg-[#080f18] p-3 text-sm text-white outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm text-gray-300">Text style *</label>
                    {options("textStyle", [
                      "Bold", "Minimal", "Fancy", "Outlined", "Shadow", "Gradient",
                    ])}
                  </div>
                </>
              )}

              <div className="space-y-2">
                <label className="text-sm text-gray-300">
                  6. Thumbnail style *
                </label>
                {options("thumbnailStyle", [
                  "Photo-realistic", "Cartoonish", "Minimalistic",
                  "Artistic", "Modern", "Vintage",
                ])}
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-300">
                  7. Additional requirements (optional)
                </label>
                <textarea
                  value={guidedAnswers.additionalRequirements}
                  maxLength={500}
                  onChange={(event) =>
                    updateAnswer("additionalRequirements", event.target.value)
                  }
                  rows={3}
                  placeholder="Any specific objects, background or composition?"
                  className="w-full rounded-lg border border-white/10 bg-[#080f18] p-3 text-sm text-white outline-none focus:border-cyan-400"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-300">
                  8. Number of variations
                </label>
                {options("thumbnailCount", ["1", "2"])}
              </div>

              <button
                onClick={handleBuildPrompt}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-3 font-semibold text-black hover:bg-cyan-400"
              >
                <Sparkles size={17} />
                Build My Prompt
              </button>
            </div>
          )}

          {notice && (
            <p role="status" className="mt-4 text-sm text-cyan-300">
              {notice}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#11141b] p-5">
          <div className="mb-3 flex items-center gap-2">
            <Check size={17} className="text-cyan-400" />
            <h2 className="font-semibold">Prompt preview</h2>
          </div>

          <p className="mb-4 whitespace-pre-wrap text-sm leading-6 text-gray-300">
            {prompt.trim() || "Your prompt will appear here after you enter or build one."}
          </p>

          <button
            onClick={handleSave}
            disabled={!prompt.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-400/40 px-4 py-3 font-semibold text-cyan-300 hover:bg-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Save size={17} />
            Save Prompt & Return to Workspace
          </button>
        </div>
      </main>
    </div>
  );
}

export default PromptStudio;
