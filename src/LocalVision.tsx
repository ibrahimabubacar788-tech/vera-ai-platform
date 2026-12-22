import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { pipeline } from "@huggingface/transformers";
import { createWorker } from "tesseract.js";

type Detection = { label: string; score: number; box: { xmin: number; ymin: number; xmax: number; ymax: number } };
let detectorPromise: Promise<any> | null = null;
let ocrWorkerPromise: ReturnType<typeof createWorker> | null = null;

async function getDetector() {
  if (!("gpu" in navigator)) throw new Error("This browser does not support WebGPU. Local vision needs a compatible browser and graphics device.");
  if (!detectorPromise) {
    detectorPromise = pipeline("object-detection", "Xenova/detr-resnet-50", { device: "webgpu" });
  }
  return detectorPromise;
}

function visionContextFallback(items: Detection[]) {
  return items.length ? `Detected objects: ${items.map(item => item.label).join(", ")}.` : "No recognizable objects detected.";
}

export default function LocalVision({ videoRef, enabled, onVisionUpdate }: { videoRef: RefObject<HTMLVideoElement | null>; enabled: boolean; onVisionUpdate: (summary: string) => void }) {
  const [status, setStatus] = useState("Vision model not loaded");
  const [results, setResults] = useState<Detection[]>([]);
  const [busy, setBusy] = useState(false);
  const [ocrText, setOcrText] = useState("");
  const [ocrStatus, setOcrStatus] = useState("Text reader not loaded");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const operationRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      operationRef.current += 1;
      setBusy(false);
      setResults([]);
      setOcrText("");
      setOcrStatus("Camera is off. No current frame is available.");
      setStatus("Camera is off. No current frame is available.");
      onVisionUpdate("");
    }
  }, [enabled, onVisionUpdate]);

  async function readText() {
    const video = videoRef.current;
    if (!enabled || !video || !video.videoWidth || busy) {
      setOcrStatus("Turn on the camera and wait for the preview before reading text.");
      return;
    }
    const operation = ++operationRef.current;
    setBusy(true);
    setOcrStatus("Preparing local text reader. Language data may download on first use…");
    setOcrText("");
    try {
      const canvas = canvasRef.current ?? document.createElement("canvas");
      canvasRef.current = canvas;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not prepare the camera frame.");
      ctx.save();
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      ctx.restore();
      if (!ocrWorkerPromise) ocrWorkerPromise = createWorker("eng");
      const worker = await ocrWorkerPromise;
      if (operation !== operationRef.current) return;
      setOcrStatus("Reading visible text locally…");
      const result = await worker.recognize(canvas);
      if (operation !== operationRef.current) return;
      const text = result.data.text.trim();
      setOcrText(text);
      setOcrStatus(text ? "Text reading complete. Check the result for recognition errors." : "No readable text found in this frame.");
      onVisionUpdate(text
        ? `Detected objects: ${results.map(item => item.label).join(", ") || "none reported"}. Text read from camera: ${text}`
        : visionContextFallback(results));
    } catch (error) {
      if (operation !== operationRef.current) return;
      ocrWorkerPromise = null;
      setOcrStatus(error instanceof Error ? error.message : "Local text reading failed.");
    } finally {
      if (operation === operationRef.current) setBusy(false);
    }
  }

  async function analyze() {
    const video = videoRef.current;
    if (!enabled || !video || !video.videoWidth || busy) {
      setStatus("Turn on the camera and wait for the preview before analyzing.");
      return;
    }
    const operation = ++operationRef.current;
    setBusy(true);
    setStatus("Loading local vision model. First download may take time…");
    try {
      const canvas = canvasRef.current ?? document.createElement("canvas");
      canvasRef.current = canvas;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not prepare the camera frame.");
      ctx.save();
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      ctx.restore();
      const model = await getDetector();
      if (operation !== operationRef.current) return;
      setStatus("Analyzing frame locally…");
      const output = await model(canvas, { threshold: 0.35 });
      if (operation !== operationRef.current) return;
      const detections = (Array.isArray(output) ? output : []) as Detection[];
      setResults(detections);
      onVisionUpdate(detections.length ? detections.map(item => `${item.label} (${Math.round(item.score * 100)}% confidence)`).join(", ") : "No recognizable objects detected.");
      setStatus(detections.length
        ? "Local object detection complete. Labels and confidence scores are estimates."
        : "No recognizable objects found in this frame.");
    } catch (error) {
      if (operation !== operationRef.current) return;
      detectorPromise = null;
      onVisionUpdate("");
      setStatus(error instanceof Error ? error.message : "Local vision could not start. Check WebGPU support and model download access.");
    } finally {
      if (operation === operationRef.current) setBusy(false);
    }
  }

  return <section className="vision-panel">
    <div className="vision-heading"><strong>LOCAL VISION</strong><span>NO HOSTED AI API</span></div>
    <button className="camera-toggle" disabled={!enabled || busy} onClick={analyze}>
      {busy ? "Analyzing…" : "Analyze what the camera sees"}
    </button>
    <p className="camera-note" role="status">{status}</p>
    <button className="camera-toggle" disabled={!enabled || busy} onClick={readText}>{busy ? "Working…" : "Read text in camera view"}</button>
    <p className="camera-note" role="status">{ocrStatus}</p>
    {ocrText && <pre className="ocr-result">{ocrText}</pre>}
    {results.length > 0 && <ul className="vision-results">{results.map((item, index) =>
      <li key={index}><span>{item.label}</span><b>{Math.round(item.score * 100)}%</b></li>
    )}</ul>}
  </section>;
}
