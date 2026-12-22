import { useEffect, useRef, useState } from "react";
import { AudioLines, Mic, Send, Sparkles, Volume2, VolumeX, CircleHelp, Settings2, PanelLeftClose, Plus, ShieldCheck, ChevronDown } from "lucide-react";
import CameraPreview from "./CameraPreview";
import { CreateMLCEngine } from "@mlc-ai/web-llm";


type SpeechResult = { transcript: string };
type SpeechEvent = { resultIndex: number; results: ArrayLike<ArrayLike<SpeechResult>> };
type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

type Message = { role: "vera" | "you"; text: string };
const starterMessages: Message[] = [{ role: "vera", text: "Hi, I’m VERA. This is an early interface preview. Local AI is being prepared. No external AI provider is required." }];

export default function App() {
  const [messages, setMessages] = useState<Message[]>(starterMessages);
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speechError, setSpeechError] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const [localStatus, setLocalStatus] = useState("LOCAL AI · NOT LOADED");
  const [localProgress, setLocalProgress] = useState("");
  const [visionContext, setVisionContext] = useState("");
  const [hardwareInfo, setHardwareInfo] = useState("Checking local AI hardware support…");
  const engineRef = useRef<any>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    const browser = navigator as Navigator & { deviceMemory?: number };
    const gpuAvailable = "gpu" in navigator;
    const memory = browser.deviceMemory ? ` · approx. ${browser.deviceMemory} GB device memory` : "";
    setHardwareInfo(`${gpuAvailable ? "WebGPU available" : "WebGPU unavailable"}${memory}`);
  }, []);

  useEffect(() => () => {
    recognitionRef.current?.stop();
    window.speechSynthesis?.cancel();
  }, []);

  function toggleVoice() {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (nextMuted) window.speechSynthesis?.cancel();
  }

  function speakReply(text: string) {
    if (muted || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    const voices = window.speechSynthesis.getVoices();
    utterance.voice = voices.find(voice => /^en-US$/i.test(voice.lang)) ?? voices.find(voice => /^en-/i.test(voice.lang)) ?? null;
    utterance.rate = 1;
    utterance.pitch = 1;
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }

  function toggleListening() {
    setSpeechError("");
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const speechApi = window as SpeechWindow;
    const Recognition = speechApi.SpeechRecognition ?? speechApi.webkitSpeechRecognition;
    if (!Recognition) {
      setSpeechError("Speech recognition is not supported in this browser. Try a recent version of Chrome.");
      return;
    }

    try {
      const recognition = new Recognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = navigator.language || "en-US";
      recognition.onresult = event => {
        let transcript = "";
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          transcript += event.results[index][0].transcript;
        }
        if (transcript.trim()) setDraft(current => current ? `${current} ${transcript.trim()}` : transcript.trim());
      };
      recognition.onerror = event => {
        setSpeechError(event.error === "not-allowed"
          ? "Microphone permission was blocked. Allow microphone access in your browser."
          : `Speech recognition stopped: ${event.error}.`);
        setListening(false);
      };
      recognition.onend = () => setListening(false);
      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      setSpeechError("The microphone could not start. Check browser permissions and try again.");
      setListening(false);
    }
  }

  async function sendMessage() {
    const text = draft.trim();
    if (!text || sending) return;
    const nextMessages = [...messages, { role: "you" as const, text }];
    setMessages(nextMessages);
    setDraft("");
    setChatError("");
    setSending(true);

    try {
      if (!("gpu" in navigator)) {
        throw new Error("This browser does not support WebGPU. VERA's local AI needs a compatible browser and device.");
      }

      let engine = engineRef.current;
      if (!engine) {
        setLocalStatus("LOADING LOCAL AI MODEL");
        engine = await CreateMLCEngine("Qwen2.5-0.5B-Instruct-q4f16_1-MLC", {
          initProgressCallback: (report: { text: string }) => setLocalProgress(report.text)
        });
        engineRef.current = engine;
        setLocalStatus("LOCAL AI READY");
      }

      const history = nextMessages
        .filter((message, index) => !(index === 0 && message.role === "vera"))
        .map(message => ({
          role: message.role === "you" ? "user" as const : "assistant" as const,
          content: message.text
        }));
      const stream = await engine.chat.completions.create({
        messages: [
          { role: "system", content: `You are VERA, an intelligent, warm, confident, conversational woman. ${visionContext ? `The latest user-approved local camera analysis detected: ${visionContext}. This is limited object-detection evidence, not a complete scene description. Be transparent about uncertainty and do not claim to see details that were not detected.` : "No camera analysis has been provided. Do not claim to see the user or their surroundings."} Speak in natural contemporary American English by default. Understand informal speech, slang, idioms and profanity without being shocked by it; you may mirror casual language when it fits, but never use hateful slurs or targeted abuse. Be expressive but not theatrical, thoughtful rather than generic, and concise without sounding robotic. Track the conversation context, answer the actual question, explain your reasoning clearly when useful, and admit uncertainty instead of inventing facts. If the user speaks another language, respond in that language when you can; if they ask to switch languages, do so. Do not claim to see camera content unless visual input is actually provided to you. Never claim to perform actions you have not performed.` },
          ...history
        ],
        temperature: 0.7,
        max_tokens: 512,
        stream: true
      });

      let reply = "";
      let responseStarted = false;
      for await (const chunk of stream) {
        const token = chunk.choices[0]?.delta?.content;
        if (typeof token === "string" && token) {
          reply += token;
          if (!responseStarted) {
            responseStarted = true;
            setMessages(current => [...current, { role: "vera", text: reply }]);
          } else {
            setMessages(current => {
              const updated = [...current];
              const last = updated[updated.length - 1];
              if (last?.role === "vera") updated[updated.length - 1] = { role: "vera", text: reply };
              return updated;
            });
          }
        }
      }

      if (!reply.trim()) throw new Error("The local AI model returned an empty response.");
      speakReply(reply.trim());
    } catch (error) {
      setChatError(error instanceof Error ? error.message : "The local AI model could not start.");
      if (!engineRef.current) setLocalStatus("LOCAL AI UNAVAILABLE");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><span>V</span></div><div><strong>VERA<span> AI</span></strong><small>THE HUMAN SIDE OF AI</small></div></div>
        <button className="new-chat" onClick={() => { setMessages(starterMessages); setChatError(""); setDraft(""); }}><Plus size={17}/> New conversation</button>
        <div className="side-label">YOUR SPACE</div>
        <button className="side-link active"><AudioLines size={17}/> Live conversation</button>
        <button className="side-link" disabled><Sparkles size={17}/> Discover <span className="soon">SOON</span></button>
        <div className="sidebar-bottom">
          <div className="privacy-note"><ShieldCheck size={17}/><span><b>Your space, your control</b><small>Privacy controls are coming soon.</small></span></div>
          <button className="profile"><div className="profile-avatar">V</div><span><b>VERA Studio</b><small>Personal workspace</small></span><ChevronDown size={15}/></button>
        </div>
      </aside>
      <section className="main-area">
        <header className="topbar">
          <div className="mobile-brand"><div className="brand-mark"><span>V</span></div><b>VERA AI</b></div>
          <div className="breadcrumb"><span>Workspace</span><span className="slash">/</span><b>Live conversation</b></div>
          <div className="top-actions"><span className="connection"><i/> {localStatus}</span><button className="icon-button" aria-label="Help"><CircleHelp size={18}/></button><button className="icon-button" aria-label="Settings"><Settings2 size={18}/></button></div>
        </header>
        <div className="workspace">
          <section className="stage-column">
            <div className="stage-heading"><div><div className="eyebrow"><span className="eyebrow-dot"/> YOUR AI COMPANION</div><h1>A more human <em>conversation.</em></h1><p>A space to think out loud, explore ideas and feel heard.</p></div><button className="stage-menu" aria-label="Collapse sidebar"><PanelLeftClose size={18}/></button></div>
            <div className="avatar-stage">
              <div className="stage-glow"/>
              <div className="orb orb-one"/><div className="orb orb-two"/>
              <div className="human-renderer-pending"><div className="human-renderer-icon">V</div><strong>PHOTOREALISTIC VERA</strong><span>REAL-TIME HUMAN RENDERER · IN DEVELOPMENT</span></div>
              <CameraPreview onVisionUpdate={setVisionContext} />
              <div className="avatar-caption"><span className="live-dot"/><span>VERA</span><small>AI COMPANION</small></div>
              <div className="stage-footer"><span><i/> HUMAN RENDERER IN DEVELOPMENT</span><span>LIVE ANIMATION NOT YET CONNECTED</span></div>
            </div>
            <div className="stage-controls">
              <div className="control-status"><span className={listening ? "pulse active" : "pulse"}/><span>{listening ? "Listening mode preview" : "Ready when you are"}</span></div>
              <div className="control-buttons"><button className="round-control" onClick={toggleVoice} aria-label={muted ? "Unmute" : "Mute"}>{muted ? <VolumeX size={18}/> : <Volume2 size={18}/>}</button><button className={listening ? "mic-button listening" : "mic-button"} onClick={toggleListening}><Mic size={19}/><span>{listening ? "Stop listening" : "Speak to text"}</span></button></div>
              <p className="control-hint">{speechError || localProgress || `${hardwareInfo}. Local model download is required; browser speech features may use online services.`}</p>
            </div>
          </section>
          <aside className="chat-panel">
            <div className="chat-header"><div><div className="chat-title">Conversation</div><div className="chat-subtitle"><span/> {sending ? "VERA is thinking" : "AI conversation"}</div></div><button className="icon-button" aria-label="Conversation options"><Settings2 size={18}/></button></div>
            <div className="chat-messages">
              <div className="date-divider"><span/> TODAY <span/></div>
              {messages.map((message, index) => <div className={message.role === "vera" ? "message-row vera-row" : "message-row user-row"} key={index}>
                {message.role === "vera" && <div className="message-avatar">V</div>}
                <div className="message-content"><div className="message-author">{message.role === "vera" ? "VERA" : "YOU"} <small>{message.role === "vera" ? "AI COMPANION" : "YOU"}</small></div><div className="message-bubble">{message.text}</div></div>
              </div>)}
              {sending && messages[messages.length - 1]?.role !== "vera" && <div className="message-row vera-row"><div className="message-avatar">V</div><div className="message-content"><div className="message-author">VERA <small>THINKING</small></div><div className="message-bubble">Preparing a response…</div></div></div>}
              {chatError && <div className="chat-error" role="alert">{chatError}</div>}
              <div className="suggestion-block"><div className="suggestion-title"><Sparkles size={14}/> START WITH SOMETHING</div><button onClick={() => setDraft("Help me think through an idea I have.")}>Help me think through an idea <span>↗</span></button><button onClick={() => setDraft("I want to learn something new today.")}>I want to learn something new <span>↗</span></button><button onClick={() => setDraft("Let's have a relaxed conversation.")}>Let's have a relaxed conversation <span>↗</span></button></div>
            </div>
            <div className="composer-wrap"><form className="composer" onSubmit={e => { e.preventDefault(); sendMessage(); }}><input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Write a message to VERA..." aria-label="Write a message to VERA"/><button type="submit" disabled={!draft.trim() || sending} aria-label="Send message"><Send size={17}/></button></form><div className="composer-foot"><span><ShieldCheck size={13}/> AI replies run locally · speech recognition may use browser services</span><span>ENTER TO SEND</span></div></div>
          </aside>
        </div>
        <footer className="app-footer"><span>VERA AI <i>•</i> BUILDING A MORE HUMAN DIGITAL EXPERIENCE</span><span>EARLY PREVIEW <i>•</i> V0.2</span></footer>
      </section>
    </main>
  );
}