import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { pipeline } from "@huggingface/transformers";

type Detection = { label: string; score: number; box: { xmin: number; ymin: number; xmax: number; ymax: number } };
let detectorPromise: Promise<any> | null = null;

async function getDetector() {
  if (!("gpu" in navigator)) throw new Error("This browser does not support WebGPU. Local vision needs a compatible browser and graphics device.");
  if (!detectorPromise) {
    detectorPromise = pipeline("object-detection", "Xenova/detr-resnet-50", { device: "webgpu" });
  }
  return detectorPromise;
}

export default function LocalVision({ videoRef, enabled, onVisionUpdate }: { videoRef: RefObject<HTMLVideoElement | null>; enabled: boolean; onVisionUpdate: (summary: string) => void }) {
  const [status, setStatus] = useState("Vision model not loaded");
  const [results, setResults] = useState<Detection[]>([]);
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) {
      setResults([]);
      setStatus("Camera is off. No current frame is available.");
    }
  }, [enabled]);

  async function analyze() {
    const video = videoRef.current;
    if (!enabled || !video || !video.videoWidth || busy) {
      setStatus("Turn on the camera and wait for the preview before analyzing.");
      return;
    }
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
      setStatus("Analyzing frame locally…");
      const output = await model(canvas, { threshold: 0.35 });
      const detections = (Array.isArray(output) ? output : []) as Detection[];
      setResults(detections);
      onVisionUpdate(detections.length ? detections.map(item => `${item.label} (${Math.round(item.score * 100)}% confidence)`).join(", ") : "No recognizable objects detected.");
      setStatus(detections.length
        ? "Local object detection complete. Labels and confidence scores are estimates."
        : "No recognizable objects found in this frame.");
    } catch (error) {
      detectorPromise = null;
      onVisionUpdate("");
      setStatus(error instanceof Error ? error.message : "Local vision could not start. Check WebGPU support and model download access.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="vision-panel">
    <div className="vision-heading"><strong>LOCAL VISION</strong><span>NO HOSTED AI API</span></div>
    <button className="camera-toggle" disabled={!enabled || busy} onClick={analyze}>
      {busy ? "Analyzing…" : "Analyze what the camera sees"}
    </button>
    <p className="camera-note" role="status">{status}</p>
    {results.length > 0 && <ul className="vision-results">{results.map((item, index) =>
      <li key={index}><span>{item.label}</span><b>{Math.round(item.score * 100)}%</b></li>
    )}</ul>}
  </section>;
}
