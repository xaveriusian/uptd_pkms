import { useCallback, useEffect, useRef, useState } from "react";
import Human from "@vladmandic/human";
import { api } from "../api.js";
import * as ui from "../ui.js";

const DEV_MODE = import.meta.env.VITE_DEV_LIVENESS_DEBUG === "true";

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

const LIVENESS_CARDS = [
  { id: 1, title: "1. Dekatkan Wajah", subtitle: "Wajah di tengah (>= 32%)" },
  { id: 2, title: "2. Hadap Kanan", subtitle: "Tolehkan kepala ke kanan" },
  { id: 3, title: "3. Hadap Kiri", subtitle: "Tolehkan kepala ke kiri" },
  { id: 4, title: "4. Kedip Mata", subtitle: "Kedipkan mata Anda" },
];

function StageBadge({ status }) {
  if (status === "done") {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
        ✓ OK
      </span>
    );
  }
  if (status === "active") {
    return (
      <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
        MENDETEKSI...
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-stone-200 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
      MENUNGGU
    </span>
  );
}

export default function FaceVerificationSection({
  previewUrl,
  onComplete,
  onMatchSelect,
  onManualFallback,
}) {
  const videoRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const captureCanvasRef = useRef(null);
  const streamRef = useRef(null);
  const humanRef = useRef(null);
  const rafRef = useRef(null);
  const countdownTimerRef = useRef(null);
  const processingRef = useRef(false);
  const stepRef = useRef(1);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState("user");
  const [modelReady, setModelReady] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [step, setStep] = useState(1);
  const [readyToCapture, setReadyToCapture] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [statusText, setStatusText] = useState(
    "Siap melakukan verifikasi wajah",
  );
  const [verifying, setVerifying] = useState(false);
  const [matchResult, setMatchResult] = useState(null);
  const [pendingCapture, setPendingCapture] = useState(null);

  const [devMetrics, setDevMetrics] = useState({
    faceScore: 0,
    boxWidthPct: 0,
    yawRad: 0,
    pitchRad: 0,
    mappedDirection: "-",
    extractMs: 0,
    bestSimilarity: null,
    matchStatus: "BELUM DIUJI",
  });

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdown(null);
  }, []);

  const stopCamera = useCallback(() => {
    clearCountdown();
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (overlayCanvasRef.current) {
      const ctx = overlayCanvasRef.current.getContext("2d");
      if (ctx) {
        ctx.clearRect(
          0,
          0,
          overlayCanvasRef.current.width,
          overlayCanvasRef.current.height,
        );
      }
    }
  }, [clearCountdown]);

  const captureCleanFrameAndEmbedding = useCallback(async () => {
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    const human = humanRef.current;
    if (!video || !canvas || video.videoWidth === 0) {
      return { file: null, embedding: null, extractMs: 0 };
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    let embedding = null;
    let extractMs = 0;
    if (human) {
      try {
        const t0 = performance.now();
        const result = await human.detect(canvas);
        extractMs = Math.round(performance.now() - t0);
        if (result?.face?.[0]?.embedding) {
          embedding = Array.from(result.face[0].embedding);
        }
      } catch {
        embedding = null;
      }
    }

    const file = await new Promise((resolve) => {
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

    return { file, embedding, extractMs };
  }, []);

  const submitVerification = useCallback(
    async ({ file, embedding, extractMs }) => {
      setVerifying(true);
      setStatusText("Memeriksa kecocokan identitas...");
      stopCamera();
      setCameraActive(false);

      if (!embedding || !Array.isArray(embedding) || embedding.length === 0) {
        setDevMetrics((prev) => ({
          ...prev,
          extractMs,
          bestSimilarity: null,
          matchStatus: "TIDAK ADA EMBEDDING",
        }));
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

        const bestSim =
          typeof data?.best_similarity === "number"
            ? data.best_similarity
            : typeof data?.similarity === "number"
              ? data.similarity
              : null;

        if (res.ok && data?.ok && data.matched && data.client) {
          setDevMetrics((prev) => ({
            ...prev,
            extractMs,
            bestSimilarity: bestSim,
            matchStatus: "COCOK",
          }));
          setPendingCapture({ file, embedding });
          setMatchResult({
            similarity: data.similarity,
            client: data.client,
          });
          setVerifying(false);
          return;
        }

        setDevMetrics((prev) => ({
          ...prev,
          extractMs,
          bestSimilarity: bestSim,
          matchStatus: "TIDAK COCOK",
        }));
      } catch {
        setDevMetrics((prev) => ({
          ...prev,
          extractMs,
          matchStatus: "GAGAL UJI",
        }));
      }

      setVerifying(false);
      onComplete({ file, embedding });
    },
    [onComplete, stopCamera],
  );

  const handleManualCaptureNow = useCallback(async () => {
    if (processingRef.current || verifying) return;
    processingRef.current = true;
    clearCountdown();
    setVerifying(true);
    setStatusText("Mengambil foto & mengekstrak fitur wajah...");
    const captured = await captureCleanFrameAndEmbedding();
    await submitVerification(captured);
  }, [
    captureCleanFrameAndEmbedding,
    clearCountdown,
    submitVerification,
    verifying,
  ]);

  const startAutoCountdown = useCallback(() => {
    if (processingRef.current || verifying || countdown !== null) return;
    let remaining = 3;
    setCountdown(remaining);
    countdownTimerRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearCountdown();
        handleManualCaptureNow();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  }, [clearCountdown, countdown, handleManualCaptureNow, verifying]);

  useEffect(() => {
    if (!cameraActive) {
      stopCamera();
      return;
    }

    let cancelled = false;
    setMatchResult(null);
    setPendingCapture(null);
    setVerifying(false);
    setCameraError("");
    setReadyToCapture(false);
    setStep(1);
    stepRef.current = 1;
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
          const overlay = overlayCanvasRef.current;
          const human = humanRef.current;
          if (!video || !human || video.readyState < 2) {
            rafRef.current = requestAnimationFrame(detectLoop);
            return;
          }

          const t0 = performance.now();
          const result = await human.detect(video);
          const detectDuration = Math.round(performance.now() - t0);
          if (cancelled || processingRef.current) return;

          if (overlay && video.videoWidth > 0) {
            if (
              overlay.width !== video.videoWidth ||
              overlay.height !== video.videoHeight
            ) {
              overlay.width = video.videoWidth;
              overlay.height = video.videoHeight;
            }
            const ctx = overlay.getContext("2d");
            if (ctx) {
              ctx.clearRect(0, 0, overlay.width, overlay.height);
              const face0 = result.face?.[0];
              if (face0?.box) {
                const [bx, by, bw, bh] = face0.box;
                ctx.strokeStyle = "#10b981";
                ctx.lineWidth = 3;
                ctx.strokeRect(bx, by, bw, bh);
                if (Array.isArray(face0.mesh)) {
                  ctx.fillStyle = "rgba(56, 189, 248, 0.7)";
                  for (let i = 0; i < face0.mesh.length; i += 6) {
                    const [mx, my] = face0.mesh[i];
                    ctx.fillRect(mx - 1, my - 1, 2, 2);
                  }
                }
              }
            }
          }

          const faces = result.face || [];
          const gestures = (result.gesture || []).map((g) => g.gesture);

          if (faces.length === 1) {
            const face = faces[0];
            const boxWidthRatio = face.box[2] / (video.videoWidth || 1);
            const faceScore = Math.round(
              (face.faceScore ?? face.score ?? 0) * 100,
            );
            const yawRad = face.rotation?.angle?.yaw ?? 0;
            const pitchRad = face.rotation?.angle?.pitch ?? 0;

            const isTurnRight = gestures.includes("facing right");
            const isTurnLeft = gestures.includes("facing left");

            const isCentered = gestures.includes("facing center");
            const isBlinking =
              gestures.includes("blink left eye") ||
              gestures.includes("blink right eye");

            let mappedDirection = "Tengah";
            if (isTurnRight) mappedDirection = "Kanan";
            else if (isTurnLeft) mappedDirection = "Kiri";

            setDevMetrics((prev) => ({
              ...prev,
              faceScore,
              boxWidthPct: Math.round(boxWidthRatio * 100),
              yawRad: Number(yawRad.toFixed(3)),
              pitchRad: Number(pitchRad.toFixed(3)),
              mappedDirection,
              extractMs: detectDuration,
            }));

            if (stepRef.current === 1) {
              if (isCentered && boxWidthRatio >= 0.32) {
                stepRef.current = 2;
                setStep(2);
                setStatusText("Bagus! Sekarang hadapkan wajah ke kanan");
              } else if (boxWidthRatio < 0.32) {
                setStatusText("Dekatkan wajah Anda ke kamera");
              } else {
                setStatusText("Hadapkan wajah lurus ke tengah kamera");
              }
            } else if (stepRef.current === 2) {
              if (isTurnRight) {
                stepRef.current = 3;
                setStep(3);
                setStatusText("Bagus! Sekarang hadapkan wajah ke kiri");
              } else {
                setStatusText("Tolehkan wajah ke kanan");
              }
            } else if (stepRef.current === 3) {
              if (isTurnLeft) {
                stepRef.current = 4;
                setStep(4);
                setStatusText("Bagus! Sekarang kedipkan mata Anda");
              } else {
                setStatusText("Tolehkan wajah ke kiri");
              }
            } else if (stepRef.current === 4) {
              if (isBlinking) {
                stepRef.current = 5;
                setStep(5);
                setStatusText(
                  "Liveness lulus! Hadapkan wajah lurus ke kamera untuk difoto.",
                );
              }
            } else if (stepRef.current === 5) {
              const ready = isCentered && !isBlinking && boxWidthRatio >= 0.32;
              setReadyToCapture(ready);
            }
          } else {
            setReadyToCapture(false);
            setDevMetrics((prev) => ({
              ...prev,
              faceScore: 0,
              boxWidthPct: 0,
              yawRad: 0,
              pitchRad: 0,
              mappedDirection: "-",
              extractMs: detectDuration,
            }));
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
  }, [cameraActive, facingMode, stopCamera]);

  async function handleBypass() {
    if (processingRef.current || verifying) return;
    processingRef.current = true;
    clearCountdown();
    setVerifying(true);
    setStatusText("Mengambil foto tanpa tantangan...");
    const captured = await captureCleanFrameAndEmbedding();
    await submitVerification(captured);
  }

  function handleCloseCamera() {
    stopCamera();
    setCameraActive(false);
  }

  function startVerification() {
    setMatchResult(null);
    setPendingCapture(null);
    setCameraActive(true);
  }

  const yawDeg = ((devMetrics.yawRad * 180) / Math.PI).toFixed(1);
  const pitchDeg = ((devMetrics.pitchRad * 180) / Math.PI).toFixed(1);
  const mirrorStyle = {
    transform: facingMode === "user" ? "scaleX(-1)" : "scaleX(1)",
  };

  return (
    <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-stone-900">
          Foto Wajah &amp; Pemeriksaan Face Liveness
        </h2>
        <p className="mt-1 text-sm text-stone-500">
          Opsional untuk pendataan tanpa identitas. Jika kamera tidak tersedia,
          pendataan tetap dapat dilanjutkan.
        </p>
      </div>

      <div className="mb-4 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-xs leading-relaxed text-sky-900">
        <strong>Privasi &amp; Persetujuan:</strong> Foto wajah hanya disimpan
        secara privat untuk dokumentasi layanan sosial, tidak dibagikan ke
        layanan pihak ketiga, dan hasil liveness bukan satu-satunya dasar
        pemberian bantuan.
      </div>

      {matchResult && (
        <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-900">
            Wajah Cocok Ditemukan ({Math.round(matchResult.similarity * 100)}%)
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {matchResult.client.foto_url ? (
              <img
                src={matchResult.client.foto_url}
                alt={matchResult.client.nama}
                className="h-20 w-20 rounded-lg border border-stone-200 object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-stone-200 text-xs text-stone-500">
                Tanpa Foto
              </div>
            )}
            <div className="space-y-1 text-sm text-stone-800">
              <p className="text-base font-semibold">{matchResult.client.nama}</p>
              <p>NIK: {matchResult.client.nik || "-"}</p>
              <span className="inline-block rounded bg-stone-200 px-2 py-0.5 text-xs font-medium text-stone-700">
                Unit: {matchResult.client.uptd === 1 ? "UPTD" : "Rehab"}
              </span>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const capture = pendingCapture || {
                  file: null,
                  embedding: null,
                };
                setMatchResult(null);
                setPendingCapture(null);
                onComplete(capture);
              }}
              className={ui.quietBtn}
            >
              Abaikan (Orang Berbeda)
            </button>
            <button
              type="button"
              onClick={() => {
                const id = matchResult.client.id;
                setMatchResult(null);
                setPendingCapture(null);
                onMatchSelect(id);
              }}
              className={ui.formSubmit}
            >
              Muat Data Klien Ini
            </button>
          </div>
        </div>
      )}

      {!cameraActive ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={startVerification}
              className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-800"
            >
              {previewUrl
                ? "Ulangi Verifikasi Wajah"
                : "Ambil Foto & Verifikasi Wajah"}
            </button>
            <button
              type="button"
              onClick={onManualFallback}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Lewati Kamera (Pendataan Manual)
            </button>
          </div>

          {previewUrl && (
            <div className="flex items-center gap-3">
              <img
                src={previewUrl}
                alt="Preview Wajah Klien"
                className="h-16 w-16 rounded-lg border border-stone-200 object-cover"
              />
              <span className="text-xs font-medium text-emerald-700">
                Foto wajah siap disimpan
              </span>
            </div>
          )}
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-4 ${
            DEV_MODE ? "lg:grid-cols-3" : "lg:grid-cols-2"
          }`}
        >
          {/* Kolom 1 — Kamera Aktif */}
          <div className="flex flex-col gap-3">
            <div className="relative overflow-hidden rounded-lg bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={mirrorStyle}
                className="aspect-[4/3] w-full object-cover"
              />
              <canvas
                ref={overlayCanvasRef}
                style={mirrorStyle}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
              {!modelReady && !cameraError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-sm text-white">
                  Memuat model deteksi wajah...
                </div>
              )}
              {countdown !== null && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-5xl font-bold text-white">
                  {countdown}
                </div>
              )}
            </div>

            <canvas ref={captureCanvasRef} className="hidden" />

            {cameraError ? (
              <p className="text-sm text-red-600">{cameraError}</p>
            ) : (
              <p className="text-center text-sm font-medium text-stone-700">
                {statusText}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setFacingMode((prev) =>
                    prev === "user" ? "environment" : "user",
                  )
                }
                disabled={verifying}
                className={ui.quietBtn}
              >
                Ganti Kamera (Depan/Belakang)
              </button>
              <button
                type="button"
                onClick={handleCloseCamera}
                disabled={verifying}
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
              >
                Tutup Kamera
              </button>
            </div>
          </div>

          {/* Kolom 2 — 4 Tahap Liveness Terpisah & Fase Siap Foto */}
          <div className="flex flex-col justify-between gap-3">
            <div className="grid grid-cols-2 gap-2.5">
              {LIVENESS_CARDS.map((card) => {
                const status =
                  step > card.id
                    ? "done"
                    : step === card.id
                      ? "active"
                      : "pending";
                return (
                  <div
                    key={card.id}
                    className={`flex flex-col justify-between rounded-lg border p-3 ${
                      status === "done"
                        ? "border-emerald-300 bg-emerald-50/70"
                        : status === "active"
                          ? "border-blue-300 bg-blue-50/70"
                          : "border-stone-200 bg-stone-50"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-stone-900">
                        {card.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-stone-500">
                        {card.subtitle}
                      </p>
                    </div>
                    <div className="mt-2">
                      <StageBadge status={status} />
                    </div>
                  </div>
                );
              })}
            </div>

            {step === 5 && (
              <div className="space-y-2.5 rounded-lg border border-emerald-300 bg-emerald-50 p-3">
                <p className="text-xs font-semibold text-emerald-900">
                  Verifikasi Liveness Berhasil! Silakan posisikan wajah lurus
                  menghadap kamera dan buka mata, lalu tekan tombol Ambil Foto.
                </p>

                <div
                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                    readyToCapture
                      ? "bg-emerald-200 text-emerald-900"
                      : "bg-amber-200 text-amber-900"
                  }`}
                >
                  {readyToCapture
                    ? "Posisi Siap Difoto ✓"
                    : "Luruskan Wajah ke Kamera"}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleManualCaptureNow}
                    disabled={verifying}
                    className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
                  >
                    Ambil Foto Identitas Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={startAutoCountdown}
                    disabled={verifying || countdown !== null}
                    className="rounded-lg border border-emerald-700 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
                  >
                    {countdown !== null
                      ? `Mengambil dalam ${countdown}...`
                      : "Foto Otomatis (3 Detik)"}
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleBypass}
              disabled={verifying}
              className="w-full rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
            >
              Lewati Tantangan (Kondisi Darurat / Tidak Kooperatif)
            </button>
          </div>

          {/* Kolom 3 — DEV MODE: Akurasi & Kalkulasi */}
          {DEV_MODE && (
            <div className="flex flex-col gap-2.5 rounded-lg border border-amber-300 bg-amber-50/60 p-3 text-xs text-stone-800">
              <div className="rounded bg-amber-200/80 px-2.5 py-1.5 text-[11px] font-bold text-amber-950">
                DEV MODE — INFORMASI PENGEMBANGAN (MATIKAN VIA
                VITE_DEV_LIVENESS_DEBUG=false SAAT LIVE)
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded border border-amber-200 bg-white p-2">
                  <span className="block text-[11px] text-stone-500">
                    Skor Deteksi (faceScore)
                  </span>
                  <span className="font-mono text-sm font-semibold">
                    {devMetrics.faceScore}%
                  </span>
                </div>
                <div className="rounded border border-amber-200 bg-white p-2">
                  <span className="block text-[11px] text-stone-500">
                    Proporsi Lebar Wajah
                  </span>
                  <span className="font-mono text-sm font-semibold">
                    {devMetrics.boxWidthPct}% (target ≥ 32%)
                  </span>
                </div>
                <div className="rounded border border-amber-200 bg-white p-2">
                  <span className="block text-[11px] text-stone-500">
                    Arah Terpetakan &amp; Yaw / Pitch
                  </span>
                  <span className="font-mono text-xs font-semibold">
                    {devMetrics.mappedDirection} | {devMetrics.yawRad} rad (
                    {yawDeg}°) / {devMetrics.pitchRad} rad ({pitchDeg}°)
                  </span>
                </div>
                <div className="rounded border border-amber-200 bg-white p-2">
                  <span className="block text-[11px] text-stone-500">
                    Waktu Ekstraksi
                  </span>
                  <span className="font-mono text-sm font-semibold">
                    {devMetrics.extractMs} ms
                  </span>
                </div>
              </div>

              <div className="rounded border border-amber-200 bg-white p-2">
                <span className="block text-[11px] text-stone-500">
                  Skor Kecocokan Database (Threshold 0.78 / 78%)
                </span>
                <div className="mt-0.5 flex items-center justify-between font-mono text-xs font-semibold">
                  <span>
                    {devMetrics.bestSimilarity !== null
                      ? `${devMetrics.bestSimilarity.toFixed(4)} (${(
                          devMetrics.bestSimilarity * 100
                        ).toFixed(1)}%)`
                      : "-"}
                  </span>
                  <span
                    className={
                      devMetrics.matchStatus === "COCOK"
                        ? "text-emerald-700"
                        : devMetrics.matchStatus === "TIDAK COCOK"
                          ? "text-red-700"
                          : "text-stone-600"
                    }
                  >
                    {devMetrics.matchStatus}
                  </span>
                </div>
              </div>

              <div className="rounded border border-amber-200 bg-white p-2">
                <span className="block font-semibold text-stone-700">
                  Rumus Cosine Similarity:
                </span>
                <code className="mt-1 block font-mono text-[11px] text-stone-900">
                  S(A, B) = (A · B) / (||A|| × ||B||)
                </code>
                <p className="mt-1 text-[11px] text-stone-600">
                  A = vektor 1024-dimensi wajah kamera saat ini, B = vektor
                  wajah tersimpan di PostgreSQL.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
