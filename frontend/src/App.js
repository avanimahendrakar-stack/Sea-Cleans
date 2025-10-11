import React, { useEffect, useRef, useState, useMemo } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import axios from "axios";

// UI components (shadcn)
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Toaster, toast } from "@/components/ui/sonner";

const BACKEND_URL = "http://127.0.0.1:8000";
const API = `${BACKEND_URL}/api`;

const Hero = () => {
  return (
    <div className="hero relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-100 via-teal-50 to-white opacity-90" />
      <div className="relative z-10 max-w-6xl mx-auto px-6 py-16 lg:py-24">
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-8">
          <div className="flex-1">
            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl leading-tight text-teal-900">
              SeaClean Vision
            </h1>
            <p className="mt-4 text-lg md:text-xl text-slate-700 max-w-2xl">
              Detect and label marine waste in images and videos — bottles, bags, cans, nets, buoys and more. Built for accuracy and speed.
            </p>
            <div className="mt-6 flex gap-3">
              <a href="#detector" data-testid="get-started-btn">
                <Button className="rounded-full bg-teal-600 hover:bg-teal-700 text-white px-6 py-2" data-testid="hero-get-started-button">Get Started</Button>
              </a>
              <a href="#dataset">
                <Button variant="outline" className="rounded-full" data-testid="hero-build-dataset-button">Build Dataset</Button>
              </a>
            </div>
          </div>
          <div className="flex-1 w-full">
            <div className="relative rounded-2xl overflow-hidden shadow-xl ring-1 ring-teal-100">
              <img
                src="https://images.unsplash.com/photo-1621451537084-482c73073a0f"
                alt="Underwater marine pollution"
                className="w-full h-[320px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-teal-900/30 to-transparent" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Detector = () => {
  const [imageFile, setImageFile] = useState(null);
  const [imageURL, setImageURL] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [threshold, setThreshold] = useState(0.3);

  const canvasRef = useRef(null);

  const onUpload = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setImageFile(f);
    setResult(null);
    const url = URL.createObjectURL(f);
    setImageURL(url);
  };

  const drawBoxes = (data) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      // Filter by confidence threshold
      const filtered = (data.detections || []).filter((d) => (d.confidence || 0) >= threshold);

      ctx.drawImage(img, 0, 0);
      ctx.lineWidth = 3;
      ctx.font = "600 16px Inter, sans-serif";
      filtered.forEach((d) => {
        const b = d.box_absolute;
        // box style per label
        ctx.strokeStyle = "#0ea5a3"; // teal-600
        ctx.fillStyle = "rgba(14,165,163,0.9)";
        ctx.strokeRect(b.xmin, b.ymin, b.xmax - b.xmin, b.ymax - b.ymin);
        const label = `${d.label} ${(d.confidence * 100).toFixed(1)}%`;
        const textWidth = ctx.measureText(label).width + 10;
        ctx.fillRect(b.xmin, Math.max(0, b.ymin - 22), textWidth, 22);
        ctx.fillStyle = "white";
        ctx.fillText(label, b.xmin + 5, Math.max(16, b.ymin - 6));
      });
    };
    img.src = imageURL;
  };
  useEffect(() => {
    if (!result || !imageURL) return;
    // Ensure the image is fully loaded before drawing to avoid 0x0 canvas
    const img = new Image();
    img.onload = () => {
      drawBoxes(result);
    };
    img.src = imageURL;
  }, [result, imageURL]);


  const submit = async () => {
    if (!imageFile) return;
    setLoading(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("file", imageFile);
      const { data } = await axios.post(`${API}/vision/detect-image`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResult(data);
      toast.success("Detections ready");
    } catch (e) {
      console.error(e);
      toast.error("Detection failed. Set GEMINI_API_KEY/OPENAI_API_KEY on server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="detector" className="py-12">
      <div className="max-w-6xl mx-auto px-6">
        <h2 className="text-2xl md:text-3xl font-semibold text-teal-900">Image Waste Detector</h2>
        <p className="text-slate-600 mt-2">Upload any ocean/marine photo. We will detect and label waste precisely.</p>
        <div className="mt-6 grid md:grid-cols-2 gap-6">
          <Card className="p-5 border-teal-100/70">
            <label className="block text-sm font-medium text-slate-700 mb-2">Upload image</label>
            <Input type="file" accept="image/*" onChange={onUpload} data-testid="image-upload-input" />
            <div className="mt-4 h-[360px] rounded-xl bg-slate-50 overflow-hidden ring-1 ring-teal-100">
              {!imageURL && (
                <div className="h-full grid place-items-center text-slate-500" data-testid="image-empty-state">Drop an underwater photo with waste</div>
              )}
              {imageURL && !result && (
                <img src={imageURL} alt="preview" className="w-full h-full object-contain" data-testid="image-preview" />
              )}
              {imageURL && result && (
                <canvas ref={canvasRef} className="w-full h-full" data-testid="image-canvas" />
              )}
            </div>
            <div className="mt-4 flex gap-3">
              <Button onClick={submit} disabled={!imageFile || loading} className="rounded-full bg-teal-600 hover:bg-teal-700" data-testid="detect-submit-button">
                {loading ? "Detecting..." : "Detect Waste"}
              </Button>
            </div>
          </Card>
          <Card className="p-5 border-teal-100/70">
            <h3 className="text-lg font-semibold text-teal-900">Detections</h3>
            {!result && <p className="mt-2 text-slate-500" data-testid="detections-empty">Results will appear here.</p>}
            {result && (
              <div className="mt-3 space-y-3" data-testid="detections-list">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-slate-600">Objects: <span className="font-semibold text-teal-900">{result.object_count}</span></div>
                  <div className="flex items-center gap-2" data-testid="confidence-threshold-control">
                    <span className="text-xs text-slate-600">Confidence</span>
                    <input type="range" min="0" max="1" step="0.01" value={threshold} onChange={(e) => setThreshold(parseFloat(e.target.value))} className="w-40" />
                    <span className="text-xs text-slate-700 w-10 text-right">{Math.round(threshold*100)}%</span>
                  </div>
                </div>
                {((result.detections || []).filter(d => (d.confidence||0) >= threshold).length === 0) && (
                  <div className="rounded-md bg-teal-50 text-teal-800 px-3 py-2 text-sm" data-testid="no-detections-banner">
                    No objects detected above the current threshold. Try lowering the slider or uploading a different image.
                  </div>
                )}
                <div className="max-h-64 overflow-auto pr-2">
                  {(result.detections||[]).filter(d => (d.confidence||0) >= threshold).map((d, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="inline-block h-2 w-2 rounded-full bg-teal-500" />
                        <span className="font-medium text-slate-800">{d.label}</span>
                      </div>
                      <div className="text-sm text-slate-600">{(d.confidence * 100).toFixed(1)}%</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </section>
  );
};

const VideoAnalyzer = () => {
  const [videoFile, setVideoFile] = useState(null);
  const [jobId, setJobId] = useState(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState(null);
  const [pollTimer, setPollTimer] = useState(null);

  const onUpload = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setVideoFile(f);
    setResult(null);
    setProgress(0);
    setStatus("ready");
  };

  const startJob = async () => {
    if (!videoFile) return;
    try {
      const fd = new FormData();
      fd.append("file", videoFile);
      const { data } = await axios.post(`${API}/video/jobs?fps=1.2&max_frames=45`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setJobId(data.job_id);
      setStatus("queued");
      toast.success("Video job created");
      pollStatus(data.job_id);
    } catch (e) {
      console.error(e);
      toast.error("Failed to create video job");
    }
  };

  const pollStatus = async (id) => {
    const t = setInterval(async () => {
      try {
        const { data } = await axios.get(`${API}/video/jobs/${id}/status`);
        setProgress(Math.round((data.progress || 0) * 100));
        setStatus(data.status);
        if (data.status === "completed" || data.status === "failed") {
          clearInterval(t);
          setPollTimer(null);
          if (data.status === "completed") {
            const res = await axios.get(`${API}/video/jobs/${id}/result`);
            setResult(res.data);
            toast.success("Video analysis complete");
          } else {
            toast.error("Video analysis failed");
          }
        }
      } catch (e) {
        console.error(e);
      }
    }, 1500);
    setPollTimer(t);
  };

  useEffect(() => () => pollTimer && clearInterval(pollTimer), [pollTimer]);

  return (
    <section id="video" className="py-12">
      <div className="max-w-6xl mx-auto px-6">
        <h2 className="text-2xl md:text-3xl font-semibold text-teal-900">Video Analyzer</h2>
        <p className="text-slate-600 mt-2">Upload any marine video; we sample frames and detect waste asynchronously.</p>
        <Card className="mt-6 p-5 border-teal-100/70">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <Input type="file" accept="video/*" onChange={onUpload} data-testid="video-upload-input" />
              <div className="mt-4">
                <Button onClick={startJob} disabled={!videoFile || status === "queued" || status === "processing"} className="rounded-full bg-teal-600 hover:bg-teal-700" data-testid="video-start-button">
                  {status === "queued" || status === "processing" ? "Processing..." : "Analyze Video"}
                </Button>
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>Status: {status}</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} className="h-2 mt-2" data-testid="video-progress-bar" />
              </div>
            </div>
            <div className="md:col-span-1">
              <div className="rounded-lg bg-teal-50 p-4 ring-1 ring-teal-100" data-testid="video-tips-card">
                <div className="text-sm font-semibold text-teal-900">Tips</div>
                <ul className="mt-2 text-sm text-teal-800 list-disc pl-5 space-y-1">
                  <li>Shorter clips analyze faster</li>
                  <li>Steady scenes improve detection</li>
                  <li>We sample ~1 frame/sec by default</li>
                </ul>
              </div>
            </div>
          </div>
        </Card>
        {result && (
          <Card className="mt-6 p-5" data-testid="video-results-card">
            <div className="text-slate-800 font-medium">Frames analyzed: {result.total_frames_analyzed}</div>
            <div className="mt-3 max-h-80 overflow-auto pr-2 space-y-2">
              {result.frame_analyses.map((f, i) => (
                <div key={i} className="p-3 rounded-lg border border-slate-100">
                  <div className="text-sm text-slate-700">Frame {f.frame_number}</div>
                  <div className="text-sm text-slate-600">Objects: {f.analysis?.object_count ?? 0}</div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </section>
  );
};

const DatasetBuilder = () => {
  const [prompt, setPrompt] = useState("Underwater scene with plastic bottles, bags and fishing nets visible");
  const [count, setCount] = useState(3);
  const [genResp, setGenResp] = useState(null);
  const [loading, setLoading] = useState(false);

  const [keywords, setKeywords] = useState("marine pollution");
  const [seedResp, setSeedResp] = useState(null);

  const generate = async () => {
    setLoading(true);
    setGenResp(null);
    try {
      const { data } = await axios.post(`${API}/dataset/synthetic`, { prompt, count, size: "1024x1024", quality: "standard" });
      setGenResp(data);
      toast.success("Synthetic images generated & annotated");
    } catch (e) {
      console.error(e);
      toast.error("Generation failed. Ensure OPENAI_API_KEY & GEMINI_API_KEY on server.");
    } finally {
      setLoading(false);
    }
  };

  const seed = async () => {
    try {
      const { data } = await axios.post(`${API}/dataset/seed`, { keywords, count: 6 });
      setSeedResp(data);
      toast.success("Seeded dataset links ready");
    } catch (e) {
      console.error(e);
      toast.error("Failed to seed dataset");
    }
  };

  return (
    <section id="dataset" className="py-12">
      <div className="max-w-6xl mx-auto px-6">
        <h2 className="text-2xl md:text-3xl font-semibold text-teal-900">Dataset Builder</h2>
        <p className="text-slate-600 mt-2">Combine synthetic generation and real images to boost coverage and accuracy.</p>
        <div className="mt-6 grid md:grid-cols-2 gap-6">
          <Card className="p-5 border-teal-100/70">
            <div className="text-lg font-semibold text-teal-900">Synthetic Generation</div>
            <label className="block text-sm mt-3 text-slate-700">Prompt</label>
            <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} data-testid="synthetic-prompt-input" />
            <div className="mt-3 flex items-center gap-3">
              <label className="text-sm text-slate-700">Count</label>
              <Input type="number" min={1} max={8} value={count} onChange={(e) => setCount(parseInt(e.target.value || '1', 10))} className="w-24" data-testid="synthetic-count-input" />
              <Button onClick={generate} disabled={loading} className="rounded-full bg-teal-600 hover:bg-teal-700" data-testid="synthetic-generate-button">{loading ? "Generating..." : "Generate + Annotate"}</Button>
            </div>
            {genResp && (
              <div className="mt-4 text-sm text-slate-700" data-testid="synthetic-results-summary">Generated: {genResp.count} images (auto-annotated)</div>
            )}
          </Card>
          <Card className="p-5 border-teal-100/70">
            <div className="text-lg font-semibold text-teal-900">Auto-Source Real Images</div>
            <label className="block text-sm mt-3 text-slate-700">Keywords</label>
            <Input value={keywords} onChange={(e) => setKeywords(e.target.value)} data-testid="autosource-keywords-input" />
            <div className="mt-3">
              <Button onClick={seed} className="rounded-full bg-teal-600 hover:bg-teal-700" data-testid="autosource-start-button">Fetch Links</Button>
            </div>
            {seedResp && (
              <div className="mt-4 space-y-2" data-testid="autosource-results-list">
                {seedResp.items.map((u, i) => (
                  <a key={i} className="block text-teal-700 hover:text-teal-900 underline" href={u} target="_blank" rel="noreferrer">{u}</a>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </section>
  );
};

const Home = () => {
  useEffect(() => {
    // sanity ping
    axios.get(`${API}/`).catch(() => {});
  }, []);

  return (
    <div>
      <Hero />
      <Detector />
      <VideoAnalyzer />
      <DatasetBuilder />
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/70 border-b border-teal-100">
          <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
            <Link to="/" className="font-display text-xl text-teal-900" data-testid="nav-brand">SeaClean Vision</Link>
            <nav className="hidden md:flex items-center gap-6 text-slate-700">
              <a href="#detector" className="hover:text-teal-700" data-testid="nav-detector">Detector</a>
              <a href="#video" className="hover:text-teal-700" data-testid="nav-video">Video</a>
              <a href="#dataset" className="hover:text-teal-700" data-testid="nav-dataset">Dataset</a>
            </nav>
          </div>
        </header>
        <Routes>
          <Route path="/" element={<Home />} />
        </Routes>
      </BrowserRouter>
      <Toaster />
    </div>
  );
}

export default App;