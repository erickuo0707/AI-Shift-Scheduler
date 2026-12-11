import { useEffect, useRef, useState } from "react";
import { cn } from "./ui/cn";

const STORAGE_KEY = "shiftwell_deskpet_hidden";
const CHEER_LINES = ["排班交給我！", "辛苦了～", "元氣滿滿！", "早晚班都 OK！", "喝杯咖啡嗎？"];
const WORRIED_LINES = ["好像還有缺額…", "再調一下看看？"];
const DONE_LINES = ["班表都排好囉！", "完美覆蓋！"];

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);
  return reduced;
}

function readHiddenPref() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeHiddenPref(hidden) {
  try {
    localStorage.setItem(STORAGE_KEY, hidden ? "1" : "0");
  } catch {
    // ignore storage errors
  }
}

/**
 * 底部互動小桌寵（含防擋設計：尺寸精巧、開彈窗自動隱藏、捲動時微透明、記住收合狀態）
 */
export function DeskPetMascot({ scheduleStatus = "idle", modalOpen = false }) {
  const reduced = usePrefersReducedMotion();
  const trackRef = useRef(null);
  const [hidden, setHidden] = useState(readHiddenPref);
  const [isMobile, setIsMobile] = useState(false);
  const [scrolling, setScrolling] = useState(false);
  const [x, setX] = useState(24);
  const [dir, setDir] = useState(1);
  const [walking, setWalking] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [happyBurst, setHappyBurst] = useState(false);
  const [bubble, setBubble] = useState("");

  const stateRef = useRef({
    x: 24,
    dir: 1,
    pausedUntil: 0,
    nextPauseAt: performance.now() + 2800,
    initialized: false,
  });
  const hoveredRef = useRef(false);
  hoveredRef.current = hovered;
  const burstRef = useRef(false);
  burstRef.current = happyBurst;
  const burstTimer = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  // 頁面捲動時微微半透明，避免遮擋閱讀表格內容
  useEffect(() => {
    let timer = null;
    const onScroll = () => {
      setScrolling(true);
      clearTimeout(timer);
      timer = setTimeout(() => setScrolling(false), 380);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
    };
  }, []);

  const size = isMobile ? 50 : 64;
  const speedPxPerSec = isMobile ? 30 : 46;
  const disabled = reduced || hidden || modalOpen;

  useEffect(() => {
    if (disabled) {
      setWalking(false);
      return;
    }

    let raf = 0;
    let last = performance.now();

    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const track = trackRef.current;
      if (track) {
        const maxX = Math.max(0, track.clientWidth - size);
        const s = stateRef.current;

        if (!s.initialized) {
          s.x = Math.min(maxX, Math.max(16, maxX * 0.15));
          s.initialized = true;
          setX(s.x);
        } else if (s.x > maxX) {
          s.x = maxX;
          setX(s.x);
        }

        if (maxX <= 8 || hoveredRef.current || burstRef.current) {
          setWalking(false);
        } else if (now < s.pausedUntil) {
          setWalking(false);
        } else {
          let nextX = s.x + s.dir * speedPxPerSec * dt;
          if (nextX >= maxX) {
            nextX = maxX;
            s.dir = -1;
            setDir(-1);
            s.pausedUntil = now + 1200 + Math.random() * 1000;
            s.nextPauseAt = s.pausedUntil + 3200 + Math.random() * 2600;
            setWalking(false);
          } else if (nextX <= 0) {
            nextX = 0;
            s.dir = 1;
            setDir(1);
            s.pausedUntil = now + 1200 + Math.random() * 1000;
            s.nextPauseAt = s.pausedUntil + 3200 + Math.random() * 2600;
            setWalking(false);
          } else if (now >= s.nextPauseAt) {
            s.pausedUntil = now + 1400 + Math.random() * 1400;
            s.nextPauseAt = s.pausedUntil + 3500 + Math.random() * 3000;
            if (Math.random() < 0.35) {
              s.dir = -s.dir;
              setDir(s.dir);
            }
            setWalking(false);
          } else {
            setWalking(true);
          }
          s.x = nextX;
          setX(nextX);
        }
      }
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [size, speedPxPerSec, disabled]);

  const triggerCheer = (customLines) => {
    const pool = customLines?.length ? customLines : CHEER_LINES;
    setBubble(pool[Math.floor(Math.random() * pool.length)]);
    setHappyBurst(true);
    clearTimeout(burstTimer.current);
    burstTimer.current = setTimeout(() => {
      setHappyBurst(false);
      setBubble("");
    }, 1800);
  };

  useEffect(() => () => clearTimeout(burstTimer.current), []);

  const prevStatus = useRef(scheduleStatus);
  useEffect(() => {
    if (scheduleStatus !== prevStatus.current) {
      prevStatus.current = scheduleStatus;
      if (!hidden && !modalOpen) {
        if (scheduleStatus === "happy") triggerCheer(DONE_LINES);
        else if (scheduleStatus === "worried") triggerCheer(WORRIED_LINES);
      }
    }
  }, [scheduleStatus, hidden, modalOpen]);

  const toggleHidden = (next) => {
    setHidden(next);
    writeHiddenPref(next);
  };

  // 開啟彈窗時自動暫時躲起來，絕不遮擋表單按鈕
  if (modalOpen) return null;

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => toggleHidden(false)}
        className="no-print fixed right-3 bottom-3 z-40 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/85 px-2.5 py-1 text-[0.72rem] font-bold text-dim shadow-xs backdrop-blur transition hover:bg-surface hover:text-ink cursor-pointer"
        title="叫回提拉米蘇小幫手"
      >
        <img
          src={`${import.meta.env.BASE_URL}mascot/mascot-default.png`}
          alt=""
          aria-hidden
          width={18}
          height={18}
          className="size-[18px] object-contain"
        />
        <span>小幫手</span>
      </button>
    );
  }

  const baseMood = scheduleStatus === "worried" ? "worried" : "default";
  const mood = happyBurst
    ? scheduleStatus === "worried" && bubble && WORRIED_LINES.includes(bubble)
      ? "worried"
      : "happy"
    : baseMood;

  return (
    <div
      ref={trackRef}
      className={cn(
        "no-print pointer-events-none fixed inset-x-3 bottom-0.5 z-40 h-[76px] max-sm:h-[60px] transition-opacity duration-200",
        scrolling && !hovered && !happyBurst ? "opacity-45" : "opacity-100"
      )}
    >
      <div
        style={{
          width: size,
          transform: reduced ? "translateX(20px)" : `translate3d(${x}px, 0, 0)`,
        }}
        className="group pointer-events-auto absolute bottom-0 left-0 select-none"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {bubble && (
          <span className="mascot-bubble pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-surface px-2.5 py-0.5 text-[0.72rem] font-bold text-ink shadow-sm">
            {bubble}
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleHidden(true);
          }}
          title="暫時收起提拉米蘇"
          aria-label="暫時收起提拉米蘇"
          className="absolute -top-1.5 -right-1.5 z-10 flex size-5 items-center justify-center rounded-full border border-line bg-surface text-[0.68rem] font-bold text-dim opacity-0 shadow-xs transition-opacity group-hover:opacity-100 max-sm:opacity-80 hover:text-ink cursor-pointer"
        >
          ×
        </button>
        <button
          type="button"
          onClick={() => triggerCheer(scheduleStatus === "happy" ? DONE_LINES : CHEER_LINES)}
          aria-label="點一下和提拉米蘇互動"
          className="block w-full border-0 bg-transparent p-0 outline-none cursor-pointer"
        >
          <span
            className="block transition-transform duration-300"
            style={{ transform: `scaleX(${dir})` }}
          >
            <img
              src={`${import.meta.env.BASE_URL}mascot/mascot-${mood}.png`}
              alt=""
              aria-hidden
              width={size}
              height={size}
              draggable={false}
              className={cn(
                "block w-full h-auto object-contain drop-shadow-[0_2px_4px_rgba(12,17,27,0.12)]",
                happyBurst
                  ? "mascot-jump"
                  : walking
                    ? "mascot-waddle"
                    : "mascot-idle"
              )}
            />
          </span>
          <span
            aria-hidden
            className={cn(
              "mx-auto -mt-1 block h-1.5 w-[56%] rounded-full bg-black/15 transition-transform duration-200",
              happyBurst ? "scale-x-75 opacity-50" : walking ? "mascot-shadow-step" : ""
            )}
          />
        </button>
      </div>
    </div>
  );
}
