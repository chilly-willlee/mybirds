"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";

export function useCarousel(count: number, start = 0) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [scrolledTo, setScrolledTo] = useState(start);
  const active = Math.max(0, Math.min(scrolledTo, count - 1));

  const goTo = useCallback((index: number, behavior: ScrollBehavior = "auto") => {
    const track = trackRef.current;
    track?.scrollTo({ left: index * track.clientWidth, behavior });
  }, []);

  const onScroll = useCallback(() => {
    const track = trackRef.current;
    if (track?.clientWidth) setScrolledTo(Math.round(track.scrollLeft / track.clientWidth));
  }, []);

  return { trackRef, active, count, goTo, onScroll };
}

type CarouselState = ReturnType<typeof useCarousel>;

function ArrowButton({ direction, onClick }: { direction: "previous" | "next"; onClick: () => void }) {
  const isPrevious = direction === "previous";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isPrevious ? "Previous photo" : "Next photo"}
      className={`absolute top-1/2 -translate-y-1/2 ${isPrevious ? "left-3" : "right-3"} hidden [@media(hover:hover)]:flex items-center justify-center w-9 h-9 rounded-full bg-black/50 hover:bg-black/70 text-white transition-colors cursor-pointer`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="w-5 h-5"
      >
        <path d={isPrevious ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} />
      </svg>
    </button>
  );
}

export function CarouselTrack({
  carousel: { trackRef, active, count, goTo, onScroll },
  className = "",
  children,
}: {
  carousel: CarouselState;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <ul
        ref={trackRef}
        onScroll={onScroll}
        className={`flex overflow-x-auto snap-x snap-mandatory overscroll-x-contain motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
      >
        {children}
      </ul>
      {active > 0 && <ArrowButton direction="previous" onClick={() => goTo(active - 1)} />}
      {active < count - 1 && <ArrowButton direction="next" onClick={() => goTo(active + 1)} />}
    </div>
  );
}

export function CarouselSlide({ children }: { children: ReactNode }) {
  return <li className="relative w-full flex-shrink-0 snap-start snap-always">{children}</li>;
}

export function CarouselDots({
  carousel: { active, count },
  onPhoto = false,
}: {
  carousel: CarouselState;
  onPhoto?: boolean;
}) {
  if (count < 2) return null;
  const [on, off] = onPhoto ? ["bg-white", "bg-white/50"] : ["bg-forest", "bg-gray-300"];
  return (
    <div aria-hidden="true" className={`flex flex-shrink-0 justify-center gap-1.5 ${onPhoto ? "" : "pt-2"}`}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`w-1.5 h-1.5 rounded-full transition-colors ${i === active ? on : off}`} />
      ))}
    </div>
  );
}
