import { useEffect, useRef, useState } from "react";
import {
  Landmark,
  Building2,
  School,
  Languages,
  Presentation,
  BookOpen,
  LayoutGrid,
  UserRound,
  Users,
  Video,
  ClipboardCheck,
  FileCheck2,
  Check,
  Cloud,
  Play,
  MousePointer2,
} from "lucide-react";
import campus from "@/assets/cloud-campus.jpg";
import explainer from "@/assets/cloud-spaces-explainer.mp4.asset.json";

const SCENE_DURATIONS = [4500, 5500, 6000, 6500, 6500, 6000]; // 35s total loop
const TOTAL_DURATION = SCENE_DURATIONS.reduce((a, b) => a + b, 0);

const SWATCHES = [
  { bg: "#f59e0b", text: "#091216" },
  { bg: "#06b6d4", text: "#091216" },
  { bg: "#bef264", text: "#091216" },
  { bg: "#10b981", text: "#ffffff" },
];

export default function CloudExplainerEnglish() {
  const [scene, setScene] = useState(0);
  const [swatchIdx, setSwatchIdx] = useState(2);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioVideoRef = useRef<HTMLVideoElement | null>(null);

  // Sync timeline with 35s loop
  useEffect(() => {
    const start = performance.now();
    const timer = window.setInterval(() => {
      const now = (performance.now() - start) % TOTAL_DURATION;
      let acc = 0;
      for (let i = 0; i < SCENE_DURATIONS.length; i++) {
        acc += SCENE_DURATIONS[i];
        if (now < acc) {
          setScene(i);
          break;
        }
      }
    }, 120);
    return () => window.clearInterval(timer);
  }, []);

  // Sync original Arabic video's instrumental audio track automatically on scroll / gesture / hover
  useEffect(() => {
    const container = containerRef.current;
    const av = audioVideoRef.current;
    if (!container || !av) return;

    const tryPlaySound = () => {
      av.muted = false;
      av.play().catch(() => {
        av.muted = true;
        av.play().catch(() => {});
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          tryPlaySound();
        } else {
          av.muted = true;
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(container);

    const onFirstGesture = () => {
      const rect = container.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        av.muted = false;
        av.play().catch(() => {});
      }
    };
    window.addEventListener("pointerdown", onFirstGesture, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("pointerdown", onFirstGesture);
    };
  }, []);

  useEffect(() => {
    if (scene !== 2) return;
    const t = window.setInterval(() => {
      setSwatchIdx((prev) => (prev + 1) % SWATCHES.length);
    }, 1300);
    return () => window.clearInterval(t);
  }, [scene]);

  const activeSwatch = SWATCHES[swatchIdx];

  return (
    <div
      ref={containerRef}
      dir="ltr"
      onMouseEnter={() => {
        const av = audioVideoRef.current;
        if (!av) return;
        av.muted = false;
        if (av.paused) av.play().catch(() => {});
      }}
      className="relative w-full aspect-video rounded-[4px] overflow-hidden bg-[#061316] text-white select-none font-sans border border-emerald-500/20"
      aria-label="UNIGATES cloud educational workspace explainer in English"
    >
      {/* Hidden audio source synced to the original explainer music */}
      <video
        ref={audioVideoRef}
        src={explainer.url}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        className="hidden"
        aria-hidden="true"
      />

      {/* Background grid & ambient glows */}
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(16,185,129,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,185,129,0.14) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />
      <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-lime-400/12 blur-3xl pointer-events-none" />

      {/* SCENE 0: Intro Brand Reveal with concentric radar rings */}
      {scene === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
          <div className="relative mb-5 flex items-center justify-center">
            <span className="absolute w-32 h-32 sm:w-40 sm:h-40 rounded-full border border-emerald-400/20 animate-ping" style={{ animationDuration: "2.6s" }} />
            <span className="absolute w-28 h-28 sm:w-32 sm:h-32 rounded-full border border-lime-300/25" />
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 flex items-center justify-center shadow-2xl shadow-emerald-500/35 ring-4 ring-emerald-400/20 ug-anim-up">
              <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14" fill="none">
                <path d="M12 18V33.6C12 40.6692 17.7308 46.4 24.8 46.4C31.8692 46.4 37.6 40.6692 37.6 33.6V18" stroke="#ffffff" strokeWidth="5.8" strokeLinecap="round" />
                <path d="M52 23.6C49.12 20.08 44.8 18 40 18C31.6053 18 24.8 24.8053 24.8 33.2C24.8 41.5947 31.6053 48.4 40 48.4C47.36 48.4 52.8 43.28 53.28 35.92H41.12" stroke="#ffffff" strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
          <div className="text-2xl sm:text-4xl md:text-5xl font-black tracking-[0.24em] text-white mb-2 ug-anim-up" style={{ animationDelay: "120ms" }}>
            UNIGATES
          </div>
          <div className="text-base sm:text-2xl md:text-3xl font-extrabold text-white/95 mb-4 ug-anim-up" style={{ animationDelay: "220ms" }}>
            Your Educational Space <span className="text-emerald-400">in the Cloud</span>
          </div>
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-lime-300 text-[10px] sm:text-xs font-bold ug-anim-up" style={{ animationDelay: "320ms" }}>
            <span className="w-1.5 h-1.5 rounded-full bg-lime-300" />
            UNIGATES Platform for Educational Institutions
          </span>
        </div>
      )}

      {/* SCENE 1: Dedicated Cloud Space per Institution with animated SVG connector lines */}
      {scene === 1 && (
        <div className="absolute inset-0 flex flex-col items-center justify-between py-6 sm:py-9 px-4 sm:px-8 text-center">
          <h3 className="text-lg sm:text-2xl md:text-3xl font-black tracking-tight ug-anim-up">
            Every educational institution has{" "}
            <span className="text-lime-300">its own dedicated space</span>
          </h3>

          <div className="relative flex flex-col items-center w-full max-w-4xl">
            <div className="relative z-10 px-6 py-3 rounded-2xl border border-lime-300/45 bg-emerald-950/85 flex items-center gap-2.5 shadow-lg shadow-emerald-500/15 ug-anim-up">
              <Cloud className="w-6 h-6 sm:w-8 sm:h-8 text-lime-300" />
              <span className="text-xs sm:text-sm font-black text-white">UNIGATES Cloud</span>
            </div>

            {/* Animated SVG connector lines */}
            <svg viewBox="0 0 600 44" className="w-full max-w-3xl h-8 sm:h-11 -my-0.5 pointer-events-none" fill="none">
              {[50, 150, 250, 350, 450, 550].map((x) => (
                <path
                  key={x}
                  d={`M 300 0 C 300 22, ${x} 18, ${x} 44`}
                  stroke="rgba(190, 242, 100, 0.55)"
                  strokeWidth="2"
                  className="ug-dash-flow"
                />
              ))}
            </svg>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-3 w-full">
              {[
                { icon: Landmark, label: "Colleges" },
                { icon: Building2, label: "Institutes" },
                { icon: School, label: "Schools" },
                { icon: Languages, label: "Language Centers" },
                { icon: Presentation, label: "Training Centers" },
                { icon: BookOpen, label: "Tutoring Centers" },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    style={{ animationDelay: `${idx * 90}ms` }}
                    className="ug-anim-up flex flex-col items-center justify-center gap-1.5 p-2.5 sm:p-3.5 rounded-2xl border border-emerald-500/35 bg-emerald-950/60 backdrop-blur-sm shadow-md"
                  >
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 flex items-center justify-center text-white">
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <span className="text-[9px] sm:text-xs font-bold text-white/95 leading-tight">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-[10px] sm:text-xs font-semibold text-emerald-100/80 ug-anim-up" style={{ animationDelay: "300ms" }}>
            An independent cloud space rented by your institution on UNIGATES
          </p>
        </div>
      )}

      {/* SCENE 2: Complete Institution Identity with animated cursor clicking swatches */}
      {scene === 2 && (
        <div className="absolute inset-0 grid grid-cols-12 items-center gap-4 sm:gap-8 p-4 sm:p-10">
          {/* Browser Mockup */}
          <div className="col-span-7 rounded-2xl border border-white/15 bg-[#0b171b] overflow-hidden shadow-2xl ug-anim-up">
            <div className="flex items-center justify-between px-3 py-2 bg-black/40 border-b border-white/10">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-400" />
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
              </div>
              <div className="px-3 py-0.5 rounded-md bg-white/5 text-[9px] sm:text-[10px] font-mono text-white/60">
                your-institution.unigates
              </div>
              <div className="w-6" />
            </div>

            <div className="flex items-center justify-between px-3 sm:px-4 py-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-lg flex items-center justify-center transition-colors duration-300"
                  style={{ backgroundColor: activeSwatch.bg, color: activeSwatch.text }}
                >
                  <svg viewBox="0 0 64 64" className="w-4 h-4" fill="none" aria-hidden="true">
                    <path d="M12 18V33.6C12 40.6692 17.7308 46.4 24.8 46.4C31.8692 46.4 37.6 40.6692 37.6 33.6V18" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
                    <path d="M52 23.6C49.12 20.08 44.8 18 40 18C31.6053 18 24.8 24.8053 24.8 33.2C24.8 41.5947 31.6053 48.4 40 48.4C47.36 48.4 52.8 43.28 53.28 35.92H41.12" stroke="currentColor" strokeWidth="5.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <span className="text-[10px] sm:text-xs font-bold text-white">Your Institution</span>
              </div>
              <div className="flex gap-1.5">
                <span className="w-6 h-1.5 rounded-full bg-white/20" />
                <span className="w-6 h-1.5 rounded-full bg-white/20" />
              </div>
            </div>

            <div className="relative h-28 sm:h-44 overflow-hidden">
              <img src={campus} alt="" className="w-full h-full object-cover opacity-55" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#061316]/90 via-[#061316]/60 to-transparent flex flex-col justify-center p-4 sm:p-6">
                <div className="text-xs sm:text-lg font-black text-white leading-snug max-w-[200px]">
                  Your Educational Gateway in the Cloud
                </div>
                <span
                  className="mt-2 inline-flex w-fit px-3 py-1 rounded-lg text-[9px] sm:text-xs font-black transition-colors duration-300"
                  style={{ backgroundColor: activeSwatch.bg, color: activeSwatch.text }}
                >
                  Start Learning
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 p-2.5 sm:p-3">
              {[0, 1, 2].map((c) => (
                <div key={c} className="p-2 rounded-lg bg-white/5 border border-white/10 space-y-1.5">
                  <span
                    className="block w-3.5 h-3.5 rounded transition-colors duration-300"
                    style={{ backgroundColor: activeSwatch.bg }}
                  />
                  <span className="block w-full h-1.5 rounded bg-white/15" />
                  <span className="block w-2/3 h-1 rounded bg-white/10" />
                </div>
              ))}
            </div>
          </div>

          {/* Right Copy + Animated Swatches + Cursor */}
          <div className="col-span-5 space-y-3 sm:space-y-4 text-left ug-anim-up" style={{ animationDelay: "140ms" }}>
            <span className="inline-flex px-3 py-1 rounded-full bg-emerald-500/15 border border-lime-300/30 text-lime-300 text-[9px] sm:text-xs font-bold">
              Your Institution Identity
            </span>
            <h3 className="text-base sm:text-2xl md:text-3xl font-black leading-tight">
              Your institution&apos;s space{" "}
              <span className="text-emerald-400">with its complete identity</span>
            </h3>
            <p className="text-[10px] sm:text-sm text-white/75 leading-relaxed">
              Your institution&apos;s name, logo, and colors on its own private cloud workspace.
            </p>
            <div className="relative flex items-center gap-2.5 pt-2">
              {SWATCHES.map((sw, idx) => (
                <span
                  key={sw.bg}
                  className={`w-6 h-6 sm:w-8 sm:h-8 rounded-lg transition-all duration-300 ${
                    swatchIdx === idx ? "ring-2 ring-white scale-110 shadow-lg" : "opacity-65"
                  }`}
                  style={{ backgroundColor: sw.bg }}
                />
              ))}
              <MousePointer2 className="w-5 h-5 text-white drop-shadow-md absolute -bottom-2 left-4 ug-cursor-move pointer-events-none" />
            </div>
          </div>
        </div>
      )}

      {/* SCENE 3: Unified Management Hub with animated SVG flow */}
      {scene === 3 && (
        <div className="absolute inset-0 flex flex-col items-center justify-between py-6 sm:py-10 px-4 sm:px-8 text-center">
          <div className="ug-anim-up">
            <h3 className="text-lg sm:text-2xl md:text-3xl font-black">
              Educational management <span className="text-emerald-400">that brings everyone together</span>
            </h3>
            <p className="text-[10px] sm:text-sm text-white/75 mt-1">
              Administration, teachers, and students in one unified space
            </p>
          </div>

          <div className="flex flex-col items-center w-full max-w-2xl">
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 flex items-center justify-center shadow-xl shadow-emerald-500/35 ring-4 ring-emerald-400/25 ug-anim-up">
              <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-12 sm:h-12" fill="none" aria-hidden="true">
                <path d="M12 18V33.6C12 40.6692 17.7308 46.4 24.8 46.4C31.8692 46.4 37.6 40.6692 37.6 33.6V18" stroke="#ffffff" strokeWidth="5.8" strokeLinecap="round" />
                <path d="M52 23.6C49.12 20.08 44.8 18 40 18C31.6053 18 24.8 24.8053 24.8 33.2C24.8 41.5947 31.6053 48.4 40 48.4C47.36 48.4 52.8 43.28 53.28 35.92H41.12" stroke="#ffffff" strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <svg viewBox="0 0 480 48" className="w-full max-w-xl h-9 sm:h-12 -my-0.5 pointer-events-none" fill="none">
              {[80, 240, 400].map((x) => (
                <path
                  key={x}
                  d={`M 240 0 C 240 24, ${x} 20, ${x} 48`}
                  stroke="rgba(52, 211, 153, 0.7)"
                  strokeWidth="2.4"
                  className="ug-dash-flow"
                />
              ))}
            </svg>

            <div className="grid grid-cols-3 gap-3 sm:gap-5 w-full">
              {[
                { icon: LayoutGrid, label: "Administration" },
                { icon: UserRound, label: "Teachers" },
                { icon: Users, label: "Students" },
              ].map((node, idx) => {
                const Icon = node.icon;
                return (
                  <div
                    key={node.label}
                    style={{ animationDelay: `${120 + idx * 110}ms` }}
                    className="ug-anim-up p-3 sm:p-5 rounded-2xl border border-emerald-500/35 bg-emerald-950/65 flex flex-col items-center gap-2 shadow-lg"
                  >
                    <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs sm:text-base font-black text-white">{node.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="h-2" />
        </div>
      )}

      {/* SCENE 4: Lectures, Assignments, Exams */}
      {scene === 4 && (
        <div className="absolute inset-0 flex flex-col items-center justify-between py-6 sm:py-10 px-4 sm:px-10 text-center">
          <div className="ug-anim-up">
            <h3 className="text-lg sm:text-2xl md:text-3xl font-black">
              <span className="text-emerald-400">Lectures</span> · Assignments · Exams
            </h3>
            <p className="text-[10px] sm:text-sm text-white/75 mt-1">
              All educational tools inside your institution&apos;s workspace
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-5 w-full max-w-4xl">
            {/* Lectures Card */}
            <div className="ug-anim-up p-3 sm:p-4 rounded-2xl border border-emerald-500/30 bg-[#0b191d] text-left space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Video className="w-4 h-4" />
                </span>
                <span className="text-xs sm:text-sm font-black">Lectures</span>
              </div>
              <div className="relative h-16 sm:h-24 rounded-xl overflow-hidden bg-black/40">
                <img src={campus} alt="" className="w-full h-full object-cover opacity-65" />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="w-8 h-8 rounded-full bg-lime-300 text-slate-900 flex items-center justify-center shadow animate-pulse">
                    <Play className="w-4 h-4 fill-current" />
                  </span>
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full bg-lime-300 rounded-full ug-progress-fill" />
              </div>
            </div>

            {/* Assignments Card */}
            <div className="ug-anim-up p-3 sm:p-4 rounded-2xl border border-emerald-500/30 bg-[#0b191d] text-left space-y-2.5" style={{ animationDelay: "120ms" }}>
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <ClipboardCheck className="w-4 h-4" />
                </span>
                <span className="text-xs sm:text-sm font-black">Assignments</span>
              </div>
              <div className="space-y-2 pt-1">
                {["Submit Lab Report", "Upload Project PDF", "Peer Review"].map((task, idx) => (
                  <div
                    key={task}
                    style={{ animationDelay: `${250 + idx * 180}ms` }}
                    className="ug-anim-up flex items-center justify-between gap-2 p-1.5 sm:p-2 rounded-lg bg-white/5"
                  >
                    <span className="text-[9px] sm:text-xs font-semibold text-white/85 truncate">{task}</span>
                    <span className="w-4 h-4 rounded bg-lime-300 text-slate-900 flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Exams Card */}
            <div className="ug-anim-up p-3 sm:p-4 rounded-2xl border border-emerald-500/30 bg-[#0b191d] text-left space-y-2.5" style={{ animationDelay: "240ms" }}>
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <FileCheck2 className="w-4 h-4" />
                </span>
                <span className="text-xs sm:text-sm font-black">Exams</span>
              </div>
              <div className="text-[9px] sm:text-xs font-bold text-white/75">Select the correct answer</div>
              <div className="space-y-1.5">
                {["A", "B", "C"].map((opt, idx) => (
                  <div
                    key={opt}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-[10px] sm:text-xs font-bold ${
                      idx === 1
                        ? "border-emerald-400 bg-emerald-500/15 text-emerald-300"
                        : "border-white/10 bg-white/5 text-white/65"
                    }`}
                  >
                    <span>Option {opt}</span>
                    <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[9px]">
                      {idx === 1 ? "✓" : opt}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="h-2" />
        </div>
      )}

      {/* SCENE 5: Finale CTA */}
      {scene === 5 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
          <img src={campus} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20 scale-105 transition-transform duration-1000" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#061316] via-[#061316]/80 to-[#061316]/70" />
          <div className="relative z-10 flex flex-col items-center max-w-2xl ug-anim-up">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 flex items-center justify-center shadow-2xl shadow-emerald-500/35 mb-3">
              <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-12 sm:h-12" fill="none">
                <path d="M12 18V33.6C12 40.6692 17.7308 46.4 24.8 46.4C31.8692 46.4 37.6 40.6692 37.6 33.6V18" stroke="#ffffff" strokeWidth="5.8" strokeLinecap="round" />
                <path d="M52 23.6C49.12 20.08 44.8 18 40 18C31.6053 18 24.8 24.8053 24.8 33.2C24.8 41.5947 31.6053 48.4 40 48.4C47.36 48.4 52.8 43.28 53.28 35.92H41.12" stroke="#ffffff" strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="text-xl sm:text-3xl font-black tracking-[0.18em] mb-1">UNIGATES</div>
            <div className="text-base sm:text-2xl md:text-3xl font-black text-white mb-2">
              Rent a <span className="text-lime-300">cloud space</span> for your educational institution
            </div>
            <p className="text-[10px] sm:text-xs font-semibold text-white/80 mb-5">
              Colleges • Institutes • Schools • Language Centers • Training Centers • Tutoring Centers
            </p>
            <span className="px-5 py-2.5 rounded-xl bg-lime-300 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-lime-300/25 animate-pulse">
              Start Your Institution&apos;s Space
            </span>
          </div>
        </div>
      )}

    </div>
  );
}
