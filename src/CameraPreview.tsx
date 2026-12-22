import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, ShieldCheck } from "lucide-react";
import LocalVision from "./LocalVision";

export default function CameraPreview({ onVisionUpdate }: { onVisionUpdate: (summary: string) => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestIdRef = useRef(0);
  const [active, setActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (active && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {
        setError("The camera preview could not play. Check browser permissions and try again.");
      });
    }
  }, [active]);

  useEffect(() => () => {
    requestIdRef.current += 1;
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
  }, []);

  async function toggleCamera() {
    setError("");
    if (active) {
      requestIdRef.current += 1;
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setActive(false);
      onVisionUpdate("");
      return;
    }

    if (starting) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera access requires HTTPS or localhost in a supported browser.");
      return;
    }

    const requestId = ++requestIdRef.current;
    setStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      if (requestId !== requestIdRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      streamRef.current = stream;
      const videoTrack = stream.getVideoTracks()[0];
      videoTrack?.addEventListener("ended", () => {
        if (requestId !== requestIdRef.current || streamRef.current !== stream) return;
        streamRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
        setActive(false);
        onVisionUpdate("");
        setError("The camera stream ended. Enable the camera again to continue.");
      }, { once: true });
      onVisionUpdate("");
      setActive(true);
    } catch (cause) {
      if (requestId !== requestIdRef.current) return;
      const name = cause instanceof Error ? cause.name : "";
      setError(name === "NotAllowedError"
        ? "Camera permission was denied. Allow camera access in your browser to preview it."
        : "The camera could not start. Check that it is connected and not being used by another app.");
    } finally {
      if (requestId === requestIdRef.current) setStarting(false);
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
      <button className="camera-toggle" onClick={toggleCamera} disabled={starting}>
        {active ? <CameraOff size={15}/> : <Camera size={15}/>}
        {starting ? "Starting camera…" : active ? "Turn camera off" : "Enable camera"}
      </button>
      <LocalVision videoRef={videoRef} enabled={active} onVisionUpdate={onVisionUpdate} />
      <p className="camera-note"><ShieldCheck size={12}/> Camera starts only when you enable it. Preview stays in this browser.</p>
      {error && <p className="camera-error" role="alert">{error}</p>}
    </div>
  );
}
