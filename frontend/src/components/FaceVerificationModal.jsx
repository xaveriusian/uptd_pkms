import { useCallback, useEffect, useRef, useState } from "react";
import Human from "@vladmandic/human";
import { api } from "../api.js";
import * as ui from "../ui.js";

const HUMAN_CONFIG = {
  modelBasePath: "https://cdn.jsdelivr.net/npm/@vladmandic/human/models/",
  face: {
    enabled: true,
    detector: { rotation: true, maxDetected: 1 },
    mesh: { enabled: true },
    iris: { enabled: true },
    description: { enabled: true },
  },
  body: { enabled: false },
  hand: { enabled: false },
  object: { enabled: false },
  segmentation: { enabled: false },
};

const LIVENESS_STEPS = [
  { id: 1, label: "1. Dekatkan wajah ke tengah kamera" },
  { id: 2, label: "2. Tengok kanan & kiri" },
  { id: 3, label: "3. Kedipkan mata" },
];

export default function FaceVerificationModal({
  open,
  onClose,
  onComplete,
  onMatchSelect,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const humanRef = useRef(null);
  const rafRef = useRef(null);
  const processingRef = useRef(false);

  const [facingMode, setFacingMode] = useState("user");
  const [modelReady, setModelReady] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [step, setStep] = useState(1);
  const [turnedLeft, setTurnedLeft] = useState(false);
  const [turnedRight, setTurnedRight] = useState(false);
  const [statusText, setStatusText] = useState("Memuat model deteksi wajah...");
  const [verifying, setVerifying] = useState(false);
  const [matchResult, setMatchResult] = useState(null);
  const [pendingCapture, setPendingCapture] = useState(null);

  const turnedLeftRef = useRef(false);
  const turnedRightRef = useRef(false);
  const stepRef = useRef(1);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const captureFrameToFile = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0) return Promise.resolve(null);

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) return resolve(null);
          resolve(
            new File([blob], "verifikasi-wajah.jpg", { type: "image/jpeg" }),
          );
        },
        "image/jpeg",
        0.92,
      );
    });
  }, []);

  const submitVerification = useCallback(
    async (embedding) => {
      setVerifying(true);
      setStatusText("Memeriksa kecocokan identitas...");
      stopCamera();

      const file = await captureFrameToFile();
      if (!embedding || !Array.isArray(embedding) || embedding.length === 0) {
        setVerifying(false);
        onComplete({ file, embedding: null });
        return;
      }

      try {
        const res = await fetch(api("/api/registrasi/verify-face"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ embedding }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok && data.matched && data.client) {
          setPendingCapture({ file, embedding });
          setMatchResult({
            similarity: data.similarity,
            client: data.client,
          });
          setVerifying(false);
          return;
        }
      } catch {
        // Fallback to new client flow if verify-face fails
      }

      setVerifying(false);
      onComplete({ file, embedding });
    },
    [captureFrameToFile, onComplete, stopCamera],
  );

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }

    let cancelled = false;
    setMatchResult(null);
    setPendingCapture(null);
    setVerifying(false);
    setCameraError("");
    setStep(1);
    stepRef.current = 1;
    setTurnedLeft(false);
    setTurnedRight(false);
    turnedLeftRef.current = false;
    turnedRightRef.current = false;
    processingRef.current = false;

    async function init() {
      try {
        if (!humanRef.current) {
          setStatusText("Memuat model deteksi wajah...");
          const human = new Human(HUMAN_CONFIG);
          await human.load();
          await human.warmup();
          if (cancelled) return;
          humanRef.current = human;
        }
        setModelReady(true);

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStatusText("Posisikan wajah di tengah kamera");

        const detectLoop = async () => {
          if (cancelled || processingRef.current) return;
          const video = videoRef.current;
          const human = humanRef.current;
          if (!video || !human || video.readyState < 2) {
            rafRef.current = requestAnimationFrame(detectLoop);
            return;
          }

          const result = await human.detect(video);
          if (cancelled || processingRef.current) return;

          const faces = result.face || [];
          const gestures = (result.gesture || []).map((g) => g.gesture);

          if (faces.length === 1) {
            const face = faces[0];
            const boxWidthRatio = face.box[2] / (video.videoWidth || 1);

            if (stepRef.current === 1) {
              const isCenter = gestures.includes("facing center");
              if (isCenter && boxWidthRatio >= 0.32) {
                stepRef.current = 2;
                setStep(2);
                setStatusText("Bagus! Sekarang tengok kanan dan kiri");
              } else if (boxWidthRatio < 0.32) {
                setStatusText("Dekatkan wajah Anda ke kamera");
              } else {
                setStatusText("Hadapkan wajah lurus ke kamera");
              }
            } else if (stepRef.current === 2) {
              if (gestures.includes("facing left")) {
                turnedLeftRef.current = true;
                setTurnedLeft(true);
              }
              if (gestures.includes("facing right")) {
                turnedRightRef.current = true;
                setTurnedRight(true);
              }
              if (turnedLeftRef.current && turnedRightRef.current) {
                stepRef.current = 3;
                setStep(3);
                setStatusText("Sekarang kedipkan mata Anda");
              }
            } else if (stepRef.current === 3) {
              const blinked =
                gestures.includes("blink left eye") ||
                gestures.includes("blink right eye");
              if (blinked) {
                processingRef.current = true;
                const embedding = face.embedding
                  ? Array.from(face.embedding)
                  : null;
                await submitVerification(embedding);
                return;
              }
            }
          } else if (faces.length === 0) {
            setStatusText("Wajah belum terdeteksi, posisikan di depan kamera");
          }

          rafRef.current = requestAnimationFrame(detectLoop);
        };

        rafRef.current = requestAnimationFrame(detectLoop);
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err?.message || "Kamera atau model deteksi wajah gagal dimuat.",
          );
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, facingMode, stopCamera, submitVerification]);

  async function handleBypass() {
    if (processingRef.current || verifying) return;
    processingRef.current = true;
    setVerifying(true);
    setStatusText("Mengambil foto tanpa tantangan...");

    let embedding = null;
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const human = humanRef.current;
      if (video && canvas && human && video.videoWidth > 0) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const result = await human.detect(canvas);
        if (result?.face?.[0]?.embedding) {
          embedding = Array.from(result.face[0].embedding);
        }
      }
    } catch {
      embedding = null;
    }

    await submitVerification(embedding);
  }

  function toggleCamera() {
    setFacingMode((prev) => (prev === "user" ? "environment" : "user"));
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-stone-900">
            Verifikasi Identitas Wajah
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-2xl leading-none text-stone-500 hover:text-red-600"
          >
            &times;
          </button>
        </div>

        {matchResult ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-900">
                Wajah Cocok Ditemukan ({Math.round(matchResult.similarity * 100)}%)
              </p>
              <div className="mt-3 flex items-center gap-4">
                {matchResult.client.foto_url ? (
                  <img
                    src={matchResult.client.foto_url}
                    alt={matchResult.client.nama}
                    className="h-20 w-20 rounded-lg object-cover border border-stone-200"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-stone-200 text-xs text-stone-500">
                    Tanpa Foto
                  </div>
                )}
                <div className="text-sm text-stone-800 space-y-1">
                  <p className="font-semibold text-base">
                    {matchResult.client.nama}
                  </p>
                  <p>NIK: {matchResult.client.nik || "-"}</p>
                  <span className="inline-block rounded bg-stone-200 px-2 py-0.5 text-xs font-medium text-stone-700">
                    Unit: {matchResult.client.uptd === 1 ? "UPTD" : "Rehab"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  onComplete(pendingCapture || { file: null, embedding: null });
                }}
                className={ui.quietBtn}
              >
                Abaikan (Orang Berbeda)
              </button>
              <button
                type="button"
                onClick={() => onMatchSelect(matchResult.client.id)}
                className={ui.formSubmit}
              >
                Muat Data Klien Ini
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-3 grid grid-cols-3 gap-2">
              {LIVENESS_STEPS.map((s) => {
                const done = step > s.id;
                const active = step === s.id;
                return (
                  <div
                    key={s.id}
                    className={`rounded-md border px-2 py-1.5 text-xs font-medium ${
                      done
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : active
                          ? "border-blue-400 bg-blue-50 text-blue-800"
                          : "border-stone-200 bg-stone-50 text-stone-500"
                    }`}
                  >
                    {s.label}
                    {s.id === 2 && active && (
                      <span className="block text-[11px] font-normal">
                        Kiri: {turnedLeft ? "✓" : "…"} | Kanan:{" "}
                        {turnedRight ? "✓" : "…"}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="relative overflow-hidden rounded-lg bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="aspect-[4/3] w-full object-cover"
              />
              {!modelReady && !cameraError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-sm text-white">
                  Memuat model deteksi wajah...
                </div>
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" />

            {cameraError ? (
              <p className="mt-2 text-center text-sm text-red-600">
                {cameraError}
              </p>
            ) : (
              <p className="mt-2 text-center text-sm font-medium text-stone-700">
                {statusText}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={toggleCamera}
                disabled={verifying}
                className={ui.quietBtn}
              >
                Ganti Kamera (Depan/Belakang)
              </button>

              <button
                type="button"
                onClick={handleBypass}
                disabled={verifying}
                className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 hover:bg-amber-100"
              >
                Lewati Tantangan (Kondisi Darurat / Tidak Kooperatif)
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
