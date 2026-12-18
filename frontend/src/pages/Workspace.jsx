import { authFetch } from "../api";
import { useNavigate } from "react-router-dom";
import { useRef, useState } from "react";
import {
  ImagePlus,
  UploadCloud,
  Link2,
  WandSparkles,
  MessageCircle,
  History,
  Download,
  Video,
  Camera,
  Square,
  Send,
  Sparkles,
  X,
  Check,
  Clock3,
} from "lucide-react";

import { Button } from "../components/ui/button";
import {
  Card,
  CardBody,
  CardFooter,
  CardMedia,
  CardText,
  CardTitle,
} from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Separator } from "../components/ui/separator";
import { Textarea } from "../components/ui/textarea";
import { Input } from "../components/ui/input";

import "../App.css";

const formats = [
  { id: "youtube", name: "YouTube", size: "1280 × 720", icon: Video },
  { id: "reels", name: "Reels / Shorts", size: "1080 × 1920", icon:  Camera },
  { id: "square", name: "Square", size: "1080 × 1080", icon: Square },
];


function Workspace({
    prompt,
    setPrompt,
    format,
    setFormat,
    setGuidedAnswers,
    guidedAnswers,
    images,
    setImages,
    generatedImages,
    setGeneratedImages,
  }) {
    const navigate = useNavigate();
  
    // Local state
    const fileInputRef = useRef(null);
  
 
    const [imageUrl, setImageUrl] = useState("");
    const [selectedImage, setSelectedImage] = useState(null);
  
    const [isDragging, setIsDragging] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);

  
    const [chatMessage, setChatMessage] = useState("");
    const [messages, setMessages] = useState([]);
  
    const [activeHistory, setActiveHistory] = useState("New project");
    const [notice, setNotice] = useState("");
  
    const MAX_IMAGES = 5;
  

const handleFile = (files) => {
  const selectedFiles = Array.from(files || []);

  const validFiles = selectedFiles.filter((file) =>
    file.type.startsWith("image/")
  );

  if (validFiles.length !== selectedFiles.length) {
    setNotice("Some files were skipped because they aren't images.");
  }

  setImages((previous) => {
    const remainingSlots = MAX_IMAGES - previous.length;

    if (remainingSlots <= 0) {
      setNotice("You can add a maximum of 5 images.");
      return previous;
    }

    const filesToAdd = validFiles.slice(0, remainingSlots);

    if (validFiles.length > remainingSlots) {
      setNotice("Only 5 reference images are allowed.");
    }

    const newImages = filesToAdd.map((file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      name: file.name,
    }));

    return [...previous, ...newImages];
  });

  setImageUrl("");
};

const handleDrop = (event) => {
  event.preventDefault();
  setIsDragging(false);
  handleFile(event.dataTransfer.files);
};

const handleImageUrl = () => {
  const url = imageUrl.trim();

  if (!url) return;

  if (images.length >= MAX_IMAGES) {
    setNotice("You can add a maximum of 5 images.");
    return;
  }

  setImages((previous) => [
    ...previous,
    {
      id: crypto.randomUUID(),
      file: null,
      previewUrl: url,
      name: "Image from URL",
    },
  ]);

  setImageUrl("");
  setNotice("");
};

const removeImage = (id) => {
  setImages((previous) => {
    const imageToRemove = previous.find((image) => image.id === id);

    if (imageToRemove?.file) {
      URL.revokeObjectURL(imageToRemove.previewUrl);
    }

    return previous.filter((image) => image.id !== id);
  });
};

const handleGenerate = async () => {
    if (images.length === 0) {
      setNotice("Upload an image or add an image URL first.");
      return;
    }
  
    if (!prompt.trim()) {
      setNotice("Please describe the thumbnail you want to create.");
      return;
    }
  
    setIsGenerating(true);
    setNotice("");
    setGeneratedImages([]);
  
    try {
      // STEP 1: Upload the reference image if it's a local file.
      let headshotUrl = images[0].previewUrl;
  
      if (images[0].file) {
        const formData = new FormData();
        formData.append("file", images[0].file);
  
        const uploadResponse = await authFetch("/api/upload-headshot", {
          method: "POST",
          body: formData,
        });
  
        if (!uploadResponse.ok) {
          const error = await uploadResponse.json();
          throw new Error(error.detail || "Image upload failed.");
        }
  
        const uploadData = await uploadResponse.json();
        headshotUrl = uploadData.url;
      }
  
      // STEP 2: Create a generation job.

      const jobResponse = await authFetch("/api/jobs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: prompt,
          num_thumbnails: Math.min(
            3,
            Math.max(1, Number(guidedAnswers?.thumbnailCount) || 1)
          ),
          headshot_url: headshotUrl,
          thumbnail_text: guidedAnswers?.thumbnailText?.trim() || "",
        }),
      });
  
      if (!jobResponse.ok) {
        const error = await jobResponse.json();
        throw new Error(error.detail || "Could not create generation job.");
      }
  
      const { job_id } = await jobResponse.json();
  
      // STEP 3: Check the job until generation finishes.
      let jobData = null;
  
      for (let attempt = 0; attempt < 80; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
  
        const statusResponse = await authFetch(`/api/jobs/${job_id}`);
  
        if (!statusResponse.ok) {
          throw new Error("Could not retrieve generation status.");
        }
  
        jobData = await statusResponse.json();
  
        if (
          jobData.status === "completed" ||
          jobData.status === "failed"
        ) {
          break;
        }
      }
  
      if (!jobData || !["completed", "failed"].includes(jobData.status)) {
        throw new Error("Generation is taking too long. Please try again.");
      }
  
      // STEP 4: Display generated thumbnails.
      const successfulImages = jobData.thumbnails
        .filter((thumbnail) => thumbnail.status === "uploaded")
        .map((thumbnail, index) => ({
          id: thumbnail.id,
          name: `Thumbnail variation ${index + 1}`,
          url:
            thumbnail.variants?.[
              format === "reels" ? "shorts" : format
            ] || thumbnail.imagekit_url,
        }));
  
      if (successfulImages.length === 0) {
        const failedThumbnail = jobData.thumbnails.find(
          (thumbnail) => thumbnail.status === "failed"
        );
  
        throw new Error(
          failedThumbnail?.error_message ||
          "No thumbnails were generated successfully."
        );
      }
  
      setGeneratedImages(successfulImages);
      setNotice(
        `${successfulImages.length} thumbnail(s) generated successfully!`
      );
  
    } catch (error) {
      console.error("Thumbnail generation error:", error);
      setNotice(error.message || "Something went wrong.");
    } finally {
      setIsGenerating(false);
    }
  };
  
    const handleDownload = async (image, fileFormat) => {
      try {
        // Fetch the generated image
        const response = await authFetch(image.url);

        if (!response.ok) {
          throw new Error("Could not download image.");
        }

        const imageBlob = await response.blob();
        const bitmap = await createImageBitmap(imageBlob);

        // Create a canvas to convert the image format
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;

        const context = canvas.getContext("2d");

        if (fileFormat === "jpg") {
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, canvas.width, canvas.height);
        }

        context.drawImage(bitmap, 0, 0);
        bitmap.close();

        const mimeType =
          fileFormat === "jpg" ? "image/jpeg" : "image/png";

        const convertedBlob = await new Promise((resolve, reject) => {
          canvas.toBlob(
            (blob) => {
              if (blob) resolve(blob);
              else reject(new Error("Image conversion failed."));
            },
            mimeType,
            0.95
          );
        });

        // Trigger download
        const downloadUrl = URL.createObjectURL(convertedBlob);
        const link = document.createElement("a");

        link.href = downloadUrl;
        link.download = `${image.name.replace(/\s+/g, "-")}.${fileFormat}`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(downloadUrl);

        setNotice(`${fileFormat.toUpperCase()} downloaded successfully!`);

      } catch (error) {
        console.error("Download error:", error);
        setNotice(
          "Download failed. Please try again or check the image URL permissions."
        );
      }
    };
   const handleSendMessage = (event) => {
    event.preventDefault();

    if (!chatMessage.trim()) return;

    setMessages((previous) => [
      ...previous,
      { role: "user", content: chatMessage },
    ]);

    setChatMessage("");
  };
  
  return (
    <div className="min-h-screen bg-[#090b10] text-white">
      {/* NAVBAR */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090b10]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between px-5 md:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500 text-black">
              <ImagePlus size={21} />
            </div>
            <span className="text-xl font-bold tracking-tight">
              Thumbly<span className="text-cyan-400">.</span>
            </span>
            <Badge variant="outline" className="hidden sm:inline-flex">
              AI Thumbnail Studio
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" className="text-gray-300">
              <History size={16} />
              <span className="hidden sm:inline">History</span>
            </Button>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-sm font-semibold">
              K
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1500px] grid-cols-1 gap-6 px-5 py-7 md:px-8 lg:grid-cols-[220px_minmax(0,1fr)]">

        {/* SIDEBAR */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-6">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                Workspace
              </p>

              <button className="flex w-full items-center gap-3 rounded-lg bg-cyan-500/10 px-3 py-3 text-sm font-medium text-cyan-400">
                <WandSparkles size={17} />
                Create thumbnail
              </button>
            </div>

            <Separator className="bg-white/10" />

            <div>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Recent projects
                </p>
                <History size={14} className="text-gray-500" />
              </div>

              {["New project", "YouTube project", "Untitled design"].map(
                (item) => (
                  <button
                    key={item}
                    onClick={() => setActiveHistory(item)}
                    className={`mb-1 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm ${
                      activeHistory === item
                        ? "bg-white/10 text-white"
                        : "text-gray-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <Clock3 size={15} />
                    <span className="truncate">{item}</span>
                  </button>
                )
              )}
            </div>

            <Separator className="bg-white/10" />

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <Sparkles size={18} className="mb-3 text-cyan-400" />
              <p className="text-sm font-semibold">Make every first impression count.</p>
              <p className="mt-2 text-xs leading-relaxed text-gray-500">
                Create eye-catching thumbnails with the help of AI.
              </p>
            </div>
          </div>
        </aside>

        {/* MAIN WORKSPACE */}
        <section className="min-w-0 space-y-6">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Badge className="border-cyan-500/20 bg-cyan-500/10 text-cyan-400">
                <Sparkles size={12} className="mr-1" />
                AI Powered
              </Badge>
              <span className="text-xs text-gray-500">Thumbnail Studio</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              Create your next <span className="text-cyan-400">thumbnail.</span>
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Bring your vision to life. Upload, describe and create.
            </p>
          </div>

          {/* IMAGE UPLOAD AND PREVIEW */}
          <div className="grid gap-5 xl:grid-cols-2">
            <Card className="border-white/10 bg-[#11141b] text-white">
            <div className="p-4">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ImagePlus size={18} className="text-cyan-400" />
                  Upload your image
                </CardTitle>
                <p className="text-sm text-gray-500">
                  Add a reference image or your headshot.
                </p>
            </div>


              <CardBody className="space-y-4">
                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex min-h-48 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center transition ${
                    isDragging
                      ? "border-cyan-400 bg-cyan-500/10"
                      : "border-white/20 bg-white/[0.02] hover:border-cyan-400/60 hover:bg-white/[0.04]"
                  }`}
                >
                 <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(event) => {
                        handleFile(event.target.files);
                        event.target.value = "";
                      }}
                    />

                    {images.length > 0 ? (
                      <div className="flex flex-col items-center">
                        <Check size={27} className="mb-2 text-green-400" />
                        <p className="text-sm font-medium">
                          {images.length} of 5 images added
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          Drop more images or click to add more
                        </p>
                      </div>
                    ) : (
                    <>
                      <UploadCloud size={32} className="mb-3 text-cyan-400" />
                      <p className="text-sm font-medium">
                        Drag and drop your image here
                      </p>
                      <p className="mt-2 text-xs text-gray-500">
                        or click to browse files
                      </p>
                      <p className="mt-3 text-xs text-gray-600">
                        PNG, JPG, WEBP
                      </p>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <Separator className="flex-1 bg-white/10" />
                  <span className="text-xs text-gray-500">OR</span>
                  <Separator className="flex-1 bg-white/10" />
                </div>

                <div className="flex gap-2">
                  <div className="relative min-w-0 flex-1">
                    <Link2
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                    />
                    <Input
                      value={imageUrl}
                      onChange={(event) => setImageUrl(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") handleImageUrl();
                      }}
                      placeholder="Paste image URL..."
                      className="border-white/10 bg-white/5 pl-9 text-white"
                    />
                  </div>
                  <Button
                    variant="secondary"
                    onClick={handleImageUrl}
                    disabled={!imageUrl.trim()}
                  >
                    Add URL
                  </Button>
                </div>

                {images.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {images.map((image) => (
                        <div
                          key={image.id}
                          className="group relative overflow-hidden rounded-xl border border-white/10 bg-black"
                        >
                          <img
                            src={image.previewUrl}
                            alt={image.name}
                            onClick={() => setSelectedImage(image)}
                            className="h-32 w-full cursor-zoom-in object-cover transition hover:scale-105"
                          />

                          <button
                            onClick={() => removeImage(image.id)}
                            className="absolute right-2 top-2 rounded-full bg-black/80 p-2 text-white hover:bg-red-500"
                            aria-label="Remove image"
                          >
                            <X size={14} />
                          </button>

                          <p className="truncate px-2 py-2 text-xs text-gray-400">
                            {image.name}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {images.length < MAX_IMAGES && (
                    <p className="text-center text-xs text-gray-500">
                      You can add {MAX_IMAGES - images.length} more images.
                    </p>
                  )}
              </CardBody>
              </Card>
      

            {/* OUTPUT PREVIEW */}
<Card className="border-white/10 bg-[#11141b] text-white">
  <div className="p-4">
    <CardTitle className="flex items-center justify-between text-base">
      <span className="flex items-center gap-2">
        <ImagePlus size={18} className="text-cyan-400" />
        Thumbnail preview
      </span>
      <Badge variant="outline" className="text-gray-400">
        {isGenerating ? "Generating..." : generatedImages.length > 0 ? "Generated" : "Preview"}
      </Badge>
    </CardTitle>
    <p className="text-sm text-gray-500">
      Your generated thumbnail will appear here.
    </p>
  </div>

  <CardBody className="space-y-4">
              {isGenerating ? (
                <div className="flex min-h-64 flex-col items-center justify-center gap-3">
                  <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/10 border-t-cyan-400" />
                  <p className="text-sm text-gray-300">Creating your thumbnail...</p>
                  <p className="text-xs text-gray-500">Please wait a moment.</p>
                </div>
              ) : generatedImages.length > 0 ? (
                <div className="space-y-4">
                  {generatedImages.map((image) => (
                    <div key={image.id} className="space-y-2">
                      <img
                        src={image.url}
                        alt={image.name}
                        className={`w-full rounded-xl border border-white/10 object-contain ${
                          format === "reels"
                            ? "max-h-[420px]"
                            : "aspect-video"
                        }`}
                      />
                      <p className="text-xs text-gray-400">{image.name}</p>
                      <div className="flex flex-wrap gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleDownload(image, "png")}
                          >
                            <Download size={15} className="mr-2" />
                            Download PNG
                          </Button>

                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleDownload(image, "jpg")}
                          >
                            <Download size={15} className="mr-2" />
                            Download JPG
                          </Button>
                       </div>
                     </div>
                  ))}
                </div>
              ) : (
                <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/20 p-6 text-center">
                  <ImagePlus size={30} className="mb-4 text-gray-500" />
                  <p className="text-sm font-medium text-gray-300">
                    Nothing generated yet
                  </p>
                  <p className="mt-2 text-xs text-gray-600">
                    Your generated thumbnail will appear here.
                  </p>
                </div>
              )}
            </CardBody>
          </Card>
        </div>

          {/* PROMPT */}
          <Card className="border-white/10 bg-[#11141b] text-white">
          <div className="p-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <WandSparkles size={18} className="text-cyan-400" />
                Describe your vision
              </CardTitle>
              <p className="text-sm text-gray-500">
                Tell AI what kind of thumbnail you want to create.
              </p>
          </div>

            <CardBody className="space-y-5">
              <Textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="Example: Create a bold YouTube thumbnail about learning Python. Use vibrant colors, dramatic lighting and large readable text..."
                className="min-h-32 resize-y border-white/10 bg-white/[0.03] text-white placeholder:text-gray-600"
              />
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300">
                  Exact text on thumbnail
                  <span className="ml-2 text-xs text-gray-500">
                    Optional
                  </span>
                </label>

                <Input
                  value={guidedAnswers.thumbnailText || ""}
                  onChange={(event) =>
                    setGuidedAnswers((previous) => ({
                      ...previous,
                      thumbnailText: event.target.value,
                    }))
                  }
                  placeholder="e.g. LEARN REACT IN 30 DAYS"
                  className="border-white/10 bg-white/5 text-white"
                />

                <p className="text-xs text-gray-500">
                  This text will be added separately to ensure correct spelling.
                </p>
              </div>

              {/* RESOLUTION */}
              <div>
                <p className="mb-3 text-sm font-medium">Choose your format</p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {formats.map((item) => {
                    const Icon = item.icon;
                    const active = format === item.id;

                    return (
                      <button
                        key={item.id}
                        onClick={() => setFormat(item.id)}
                        className={`rounded-xl border p-3 text-left transition ${
                          active
                            ? "border-cyan-400 bg-cyan-500/10"
                            : "border-white/10 bg-white/[0.02] hover:border-white/30"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Icon
                            size={19}
                            className={active ? "text-cyan-400" : "text-gray-400"}
                          />
                          {active && (
                            <Check size={15} className="text-cyan-400" />
                          )}
                        </div>
                        <p className="mt-3 text-sm font-medium">{item.name}</p>
                        <p className="mt-1 text-xs text-gray-500">{item.size}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                        <p className="text-sm font-semibold text-white">
                            Need help with your prompt?
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                            Use Quick Enhance or build a detailed prompt with Guided Mode.
                        </p>
                        </div>

                        <Button
                        onClick={() => navigate("/prompt-studio")}
                        className="shrink-0 bg-cyan-500 text-black hover:bg-cyan-400"
                        >
                        <WandSparkles size={16} className="mr-2" />
                        Open Prompt Studio
                        </Button>
                    </div>
             </div>
                {notice && (
                  <p className="text-center text-sm text-cyan-300">
                    {notice}
                  </p>
                )}

                <div className="mt-5">
                  <Button
                    className="w-full bg-cyan-500 text-black hover:bg-cyan-400"
                    onClick={handleGenerate}
                    disabled={isGenerating}
                  >
                    <Sparkles size={16} className="mr-2" />
                    {isGenerating ? "Generating..." : "Generate Thumbnail"}
                  </Button>
                </div>
            </CardBody>
          </Card>

          {/* FOLLOW-UP CHAT */}
          <Card className="border-white/10 bg-[#11141b] text-white">
            <div className="p-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageCircle size={18} className="text-cyan-400" />
                Follow-up instructions
              </CardTitle>
              <p className="text-sm text-gray-500">
                Refine your idea with additional instructions.
              </p>
            </div>

            <CardBody className="space-y-4">
              {messages.length > 0 ? (
                <div className="space-y-3">
                  {messages.map((message, index) => (
                    <div
                      key={index}
                      className="ml-auto max-w-[85%] rounded-xl bg-cyan-500/10 p-3 text-sm text-cyan-100"
                    >
                      {message.content}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl bg-white/[0.03] p-4 text-center text-sm text-gray-500">
                  Your conversation will appear here.
                </div>
              )}

              <form onSubmit={handleSendMessage} className="flex gap-2">
                <Input
                  value={chatMessage}
                  onChange={(event) => setChatMessage(event.target.value)}
                  placeholder="e.g. Make the text bigger and use a blue background..."
                  className="min-w-0 border-white/10 bg-white/5 text-white"
                />
                <Button
                  type="submit"
                  disabled={!chatMessage.trim()}
                  className="bg-cyan-500 text-black hover:bg-cyan-400"
                >
                  <Send size={17} />
                </Button>
              </form>
            </CardBody>
          </Card>

          <footer className="pb-5 text-center text-xs text-gray-600">
            Thumbly · Make every first impression count.
          </footer>
        </section>
      </main>
      {selectedImage && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6"
            onClick={() => setSelectedImage(null)}
          >
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute right-6 top-6 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
            >
              <X size={22} />
            </button>

            <img
              src={selectedImage.previewUrl}
              alt={selectedImage.name}
              onClick={(event) => event.stopPropagation()}
              className="max-h-[85vh] max-w-[90vw] rounded-xl object-contain"
            />
          </div>
        )}
    </div>
  );
}

export default Workspace;
