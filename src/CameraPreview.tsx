import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, ShieldCheck, ScanEye } from "lucide-react";
import LocalVision from "./LocalVision";

export default function CameraPreview({ onVisionUpdate }: { onVisionUpdate: (summary: string) => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState("");
  const [snapshotStatus, setSnapshotStatus] = useState("");

  useEffect(() => {
    if (active && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play();
    }
  }, [active]);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
  }, []);

  function captureFrame() {
    const video = videoRef.current;
    if (!video || !active || !video.videoWidth) {
      setSnapshotStatus("Turn on the camera before capturing a frame.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) { setSnapshotStatus("Could not capture this frame."); return; }
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    setSnapshotStatus("Frame captured locally. Visual AI is not connected yet.");
  }

  async function toggleCamera() {
    setError("");
    if (active) {
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setActive(false);
      onVisionUpdate("");
      setSnapshotStatus("");
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera access requires HTTPS or localhost in a supported browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      streamRef.current = stream;
      setSnapshotStatus("");
      onVisionUpdate("");
      setActive(true);
    } catch (cause) {
      const name = cause instanceof Error ? cause.name : "";
      setError(name === "NotAllowedError"
        ? "Camera permission was denied. Allow camera access in your browser to preview it."
        : "The camera could not start. Check that it is connected and not being used by another app.");
    }
  }

  return (
    <div className="camera-preview">
      <div className="camera-preview-screen">
        {active
          ? <video ref={videoRef} autoPlay muted playsInline aria-label="Live camera preview" />
          : <div className="camera-idle"><Camera size={21}/><span>CAMERA OFF</span><small>VERA cannot see the room yet</small></div>}
        <span className={active ? "camera-state active" : "camera-state"}>
          <i /> {active ? "CAMERA ON · LOCAL PREVIEW" : "PRIVATE"}
        </span>
      </div>
      <button className="camera-toggle" onClick={toggleCamera}>
        {active ? <CameraOff size={15}/> : <Camera size={15}/>}
        {active ? "Turn camera off" : "Enable camera"}
      </button>
      {active && <button className="camera-toggle" onClick={captureFrame}><ScanEye size={15}/> Capture frame for vision</button>}
      <LocalVision videoRef={videoRef} enabled={active} onVisionUpdate={onVisionUpdate} />
      {snapshotStatus && <p className="camera-note" role="status">{snapshotStatus}</p>}
      <p className="camera-note"><ShieldCheck size={12}/> Camera starts only when you enable it. Preview stays in this browser.</p>
      {error && <p className="camera-error" role="alert">{error}</p>}
    </div>
  );
}
