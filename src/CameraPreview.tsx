import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, ShieldCheck } from "lucide-react";
import LocalVision from "./LocalVision";

export default function CameraPreview({ onVisionUpdate }: { onVisionUpdate: (summary: string) => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (active && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play();
    }
  }, [active]);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
  }, []);

  async function toggleCamera() {
    setError("");
    if (active) {
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setActive(false);
      onVisionUpdate("");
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
      <LocalVision videoRef={videoRef} enabled={active} onVisionUpdate={onVisionUpdate} />
      <p className="camera-note"><ShieldCheck size={12}/> Camera starts only when you enable it. Preview stays in this browser.</p>
      {error && <p className="camera-error" role="alert">{error}</p>}
    </div>
  );
}
