"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const EXIT_ANIMATION_MS = 200;

interface PortfolioUpdateModalProps {
  /**
   * When true, a dismissal is remembered for the current browser session.
   * When false (default), the announcement shows again on every page load
   * or refresh.
   */
  persistDismissal?: boolean;
  /**
   * Key used to remember dismissal when `persistDismissal` is enabled.
   * Bump it when the announcement changes and should be shown again.
   */
  storageKey?: string;
  /** Delay before the modal appears, in milliseconds. */
  delayMs?: number;
}

export function PortfolioUpdateModal({
  persistDismissal = false,
  storageKey = "portfolio-update-announcement",
  delayMs = 600,
}: PortfolioUpdateModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const closeTimer = useRef<number | null>(null);
  const isClosingRef = useRef(false);

  // Show the announcement on every page load, or once per session when
  // dismissal persistence is enabled and it was already dismissed.
  useEffect(() => {
    if (persistDismissal) {
      let dismissed = false;
      try {
        dismissed = window.sessionStorage.getItem(storageKey) === "1";
      } catch {
        // Storage may be unavailable (private mode, blocked cookies):
        // fall back to showing the announcement.
      }
      if (dismissed) return;
    }

    const showTimer = window.setTimeout(() => setIsOpen(true), delayMs);
    return () => window.clearTimeout(showTimer);
  }, [persistDismissal, storageKey, delayMs]);

  const dismiss = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    if (persistDismissal) {
      try {
        window.sessionStorage.setItem(storageKey, "1");
      } catch {
        // Dismissal still works for this page view even if storage fails.
      }
    }

    setIsClosing(true);
    closeTimer.current = window.setTimeout(
      () => setIsOpen(false),
      EXIT_ANIMATION_MS
    );
  }, [persistDismissal, storageKey]);

  // Lock background scrolling while the modal is open (without layout shift).
  useEffect(() => {
    if (!isOpen) return;

    const { body, documentElement } = document;
    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - documentElement.clientWidth;

    body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;
    };
  }, [isOpen]);

  // Move focus into the dialog and restore it when the dialog closes.
  useEffect(() => {
    if (!isOpen) return;

    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => dialogRef.current?.focus(), 50);

    return () => {
      window.clearTimeout(focusTimer);
      previouslyFocused.current?.focus?.();
    };
  }, [isOpen]);

  // Close on Escape and keep Tab focus inside the dialog.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable =
        dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (!focusable || focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (
        event.shiftKey &&
        (active === first || active === dialogRef.current)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, dismiss]);

  // Clear a pending close timer if the component unmounts first.
  useEffect(
    () => () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    },
    []
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="presentation"
    >
      {/* Blurred backdrop: clicking it dismisses the modal. */}
      <div
        aria-hidden="true"
        onClick={dismiss}
        className={`absolute inset-0 bg-slate-950/60 backdrop-blur-[6px] ${
          isClosing ? "animate-modal-overlay-out" : "animate-modal-overlay"
        }`}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="portfolio-update-title"
        aria-describedby="portfolio-update-description"
        tabIndex={-1}
        className={`relative max-h-[calc(100dvh-2rem)] w-full max-w-[540px] overflow-y-auto rounded-3xl border border-white/10 bg-slate-900/90 text-white shadow-[0_32px_90px_-20px_rgba(0,0,0,0.85)] outline-none backdrop-blur-2xl ${
          isClosing ? "animate-modal-content-out" : "animate-modal-content"
        }`}
      >
        {/* Decorative glows and top accent line. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-blue-500/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-16 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/60 to-transparent"
        />

        <button
          type="button"
          onClick={dismiss}
          aria-label="Close announcement"
          className="absolute right-4 top-4 z-10 rounded-full p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="relative p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center gap-3 sm:gap-4">
            <div className="relative">
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-2xl bg-blue-500/40 blur-xl"
              />
              <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/25">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-7 w-7"
                  aria-hidden="true"
                >
                  <path d="M4 17a8 8 0 0 1 16 0" />
                  <path d="M12 9v8" />
                  <path d="M2 17h20v1.2a1.8 1.8 0 0 1-1.8 1.8H3.8A1.8 1.8 0 0 1 2 18.2V17Z" />
                </svg>
              </div>
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 flex h-3.5 w-3.5"
              >
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-70" />
                <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-slate-900 bg-cyan-300" />
              </span>
            </div>

            <span className="inline-flex items-center rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-300">
              A new experience is in the works
            </span>
          </div>

          <h2
            id="portfolio-update-title"
            className="text-2xl font-semibold tracking-tight text-white sm:text-[28px] sm:leading-tight"
          >
            Something Better Is Coming.
          </h2>

          <p
            id="portfolio-update-description"
            className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-[15px]"
          >
            You&apos;re currently viewing the previous version of my portfolio.
            I&apos;m working on a redesigned experience with updated projects,
            new technologies, and an improved look. Stay tuned!
          </p>

          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="relative flex h-2 w-2"
              >
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-400" />
              </span>
              <p className="text-xs font-medium text-slate-200 sm:text-sm">
                Portfolio Redesign in Progress
              </p>
            </div>
            <div
              aria-hidden="true"
              className="mt-3 h-1 overflow-hidden rounded-full bg-white/10"
            >
              <div className="animate-progress-shimmer h-full w-1/3 rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-blue-500" />
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={dismiss}
              className="group inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition-all duration-300 hover:from-blue-500 hover:to-cyan-400 hover:shadow-blue-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 motion-safe:hover:-translate-y-0.5"
            >
              Explore Current Portfolio
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={dismiss}
              className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 px-6 py-3 text-sm font-medium text-slate-200 transition-colors duration-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
            >
              Got It
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
