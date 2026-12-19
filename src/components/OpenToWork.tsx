import { useI18n } from "@/i18n/context";
import { track } from "@/utils/analytics";
import {
  hasSeenOpenToWork,
  markOpenToWorkSeen,
  shouldShowOpenToWork,
} from "@/utils/open-to-work";
import { useEffect, useId, useRef, useState } from "react";

/** Let the page settle and the visitor get their bearings first. */
const OPEN_DELAY_MS = 2500;

const PHOTO = "/zakiego.webp";
const RESUME_URL = "https://resume.zakiego.com";

/** A dialog that steals focus mid-typing loses what was being typed. */
function isTyping() {
  const el = document.activeElement;
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    (el instanceof HTMLElement && el.isContentEditable)
  );
}

function getStore() {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/**
 * A friendly hello from Zaki, shown once per visitor: open to work, with a
 * link to the resume. Once closed, Zaki's photo stays in the bottom corner,
 * on later visits too, and opens the dialog again.
 *
 * Built on the native <dialog>: showModal() gives the focus trap, Escape,
 * the inert page behind it and the backdrop without a UI library.
 */
export function OpenToWork() {
  const { ui } = useI18n();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  /** "enter" right after closing the dialog; "static" on later page views. */
  const [bubble, setBubble] = useState<"hidden" | "enter" | "static">("hidden");

  useEffect(() => {
    const store = getStore();
    if (hasSeenOpenToWork(store)) {
      setBubble("static");
      return;
    }
    if (!shouldShowOpenToWork(store)) return;

    // Load the photo now, so the dialog doesn't open on an empty circle.
    new Image().src = PHOTO;

    let timer: ReturnType<typeof setTimeout>;
    const onVisible = () => {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", onVisible);
      tryOpen();
    };
    const tryOpen = () => {
      // A background tab would mark it seen with nobody looking.
      if (document.hidden) {
        document.addEventListener("visibilitychange", onVisible);
        return;
      }
      // Wait out the typing, then try again a moment later.
      if (isTyping()) {
        timer = setTimeout(tryOpen, 1000);
        return;
      }
      // Mark it before it shows, so a reload mid-dialog doesn't repeat it.
      if (!markOpenToWorkSeen(getStore())) return;
      setOpen(true);
      track("open-to-work-view");
    };
    timer = setTimeout(tryOpen, OPEN_DELAY_MS);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Focus the dialog itself rather than a button, so screen readers
      // announce it and no focus ring greets the visitor.
      contentRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <>
      {bubble !== "hidden" && !open && (
        <button
          type="button"
          aria-label={ui.openToWorkBubble}
          onClick={() => {
            setOpen(true);
            track("open-to-work-reopen");
          }}
          className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] end-4 z-40 size-11 cursor-pointer rounded-full border border-amber-300/30 bg-[#0d2e26] p-0.5 shadow-lg shadow-black/30 transition-transform duration-150 ease-out active:scale-[0.97] sm:bottom-6 sm:end-6 ${
            // Arrives just after the dialog finishes closing.
            bubble === "enter" ? "animate-rise-in [animation-delay:150ms]" : ""
          }`}
        >
          <img
            src={PHOTO}
            alt=""
            width={40}
            height={40}
            className="size-full rounded-full object-cover"
          />
          <span
            aria-hidden="true"
            className="absolute -start-1.5 -top-1.5 origin-[70%_70%] animate-wave-idle text-sm leading-none"
          >
            👋
          </span>
        </button>
      )}

      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the click only catches a tap on the backdrop; the keyboard closes it with Escape natively. */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        // Escape, "Maybe later" and a tap on the backdrop all land here.
        onClose={() => {
          setOpen(false);
          setBubble("enter");
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-sm overflow-visible rounded-3xl border border-emerald-500/20 bg-[#0d2e26] p-0 text-white shadow-2xl shadow-black/50 backdrop:bg-black/60 open:animate-dialog-in open:backdrop:animate-backdrop-in"
      >
        <div
          ref={contentRef}
          tabIndex={-1}
          className="flex flex-col items-center gap-5 p-6 text-center outline-none"
        >
          <img
            src={PHOTO}
            alt=""
            width={64}
            height={64}
            className="size-16 rounded-full border-2 border-amber-300/30 object-cover"
          />
          <div className="flex flex-col gap-2">
            <h2
              id={titleId}
              className="flex items-center justify-center gap-2 text-lg font-semibold text-amber-50"
            >
              {ui.openToWorkTitle}
              <span
                aria-hidden="true"
                className="inline-block origin-[70%_70%] animate-wave font-normal"
              >
                👋
              </span>
            </h2>
            <p className="text-balance text-sm leading-relaxed text-emerald-100/80">
              {ui.openToWorkBefore}
              <span className="relative inline-block whitespace-nowrap font-medium text-amber-100">
                {ui.openToWorkHighlight}
                {/* A zigzag underline that draws itself in once, in reading
                    order: left to right, or right to left in Arabic. */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 96 6"
                  preserveAspectRatio="none"
                  className="absolute -bottom-1 start-0 h-1 w-full animate-draw-x overflow-visible text-amber-300 rtl:animate-draw-x-rtl"
                >
                  <polyline
                    points="0,5 6,1 12,5 18,1 24,5 30,1 36,5 42,1 48,5 54,1 60,5 66,1 72,5 78,1 84,5 90,1 96,5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </span>
              {ui.openToWorkAfter}
            </p>
          </div>
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="h-10 cursor-pointer rounded-full px-5 text-sm font-medium text-emerald-100/80 transition-[color,transform] duration-150 ease-out hover:text-amber-100 active:scale-[0.97]"
            >
              {ui.openToWorkLater}
            </button>
            <a
              href={RESUME_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-umami-event="resume-click"
              data-umami-event-location="open-to-work"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-amber-400 px-5 text-sm font-semibold text-emerald-950 transition-[background-color,transform] duration-150 ease-out hover:bg-amber-300 active:scale-[0.97]"
            >
              {ui.openToWorkCta}
              <span aria-hidden="true" className="rtl:-scale-x-100">
                ↗
              </span>
            </a>
          </div>
        </div>
      </dialog>
    </>
  );
}
