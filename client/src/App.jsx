import { useState, useRef } from "react";

export default function App() {
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState({});
  const [loading, setLoading] = useState(false);
  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);

  const startRecording = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder.current = new MediaRecorder(stream);

    audioChunks.current = [];

    mediaRecorder.current.ondataavailable = (e) => {
      audioChunks.current.push(e.data);
    };

    mediaRecorder.current.start();
    setRecording(true);
  };

  const stopRecording = async () => {
    setLoading(true);
    return new Promise((resolve, reject) => {
      if (!mediaRecorder.current) {
        reject("No recorder active");
        return;
      }

      // Ensure onstop is registered BEFORE calling stop()
      mediaRecorder.current.onstop = async () => {
        try {
          setRecording(false);

          // Combine audio chunks
          const blob = new Blob(audioChunks.current, { type: "audio/webm" });

          // Reset chunks for next recording
          audioChunks.current = [];

          // Prepare form data
          const form = new FormData();
          form.append("audio", blob, "recording.webm");

          // Send to backend
          // const res = await fetch("http://localhost:4000/api/project-info", {
          //   method: "POST",
          //   body: form,
          // });

          const res = await fetch("https://whisperapp-oo3a.onrender.com", {
            method: "POST",
            body: form,
          });

          const data = await res.json();
          console.log(data);

          if (data.error) {
            setTranscript("Transcription error: " + data.error);
          } else {
            setTranscript(JSON.parse(data.projectInfo) || "No text detected");
          }
          setLoading(false);
          resolve();
        } catch (err) {
          console.error("Stop recording error:", err);
          reject(err);
        }
      };

      // Now safely stop the recorder
      mediaRecorder.current.stop();
    });
  };

  return (
    <div className="flex h-screen p-10 bg-gray-50">
      {/* Left */}
      <div className="flex flex-col gap-6 w-1/3">
        <h1 className="text-3xl font-bold">Voice Recorder</h1>

        {!recording ? (
          <button
            onClick={startRecording}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700"
          >
            🎤 Start Recording
          </button>
        ) : (
          <button
            onClick={stopRecording}
            className="px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700"
          >
            ⛔ Stop Recording
          </button>
        )}

        {/* Recording bar */}
        {recording && (
          <div className="h-3 w-full bg-red-500 animate-pulse rounded"></div>
        )}
      </div>

      {/* Right */}
      <div className="flex flex-col gap-6 pl-10 w-2/3">
        <h2 className="text-xl font-semibold mb-3">Project summary</h2>
        <div className="border rounded-lg p-4 w-full bg-white shadow-sm">
          {loading ? (
            <LoadingIcon />
          ) : (
            Object.entries(transcript)
              .filter(
                ([_, value]) =>
                  value !== null && value !== undefined && value !== ""
              )
              .map(([key, value]) => (
                <div key={key} className="p-2 mb-2 rounded bg-gray-100">
                  <span className="font-semibold text-gray-800">{`${key} : `}</span>
                  <span className="text-gray-700">{String(value)}</span>
                </div>
              ))
          )}
        </div>
      </div>
    </div>
  );
}

const LoadingIcon = () => (
  <svg
    className="animate-spin h-6 w-6 text-gray-600"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8v4a4 4 0 
    00-4 4H4z"
    />
  </svg>
);
