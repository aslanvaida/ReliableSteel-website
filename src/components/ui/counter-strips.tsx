import { useEffect, useRef, useState, type ReactNode } from "react";

export type StripItem = {
  src: string;
  alt?: string;
  /** Play `src` as a muted, looping video instead of an image. */
  video?: boolean;
  poster?: string;
  /** Shown in the tile's corner on hover. */
  title?: string;
  meta?: string;
  href?: string;
};

type Props = {
  /** The row hanging from the top (runs left as you scroll down) and the one standing on the bottom (runs right). */
  top: StripItem[];
  bottom: StripItem[];
  /** The slope of the cut between the rows, in degrees: positive falls from left to right. */
  angle?: number;
  /** The width of the band between the two rows, in pixels. */
  band?: number;
  /** Space between the pictures in a row, in pixels. */
  gap?: number;
  /** How far the rows travel per pixel of wheel, trackpad or page scroll. */
  speed?: number;
  /** A slow, steady glide when nothing moves them, in pixels per second, in the direction they last went. */
  drift?: number;
  /** How far the rows lean when moved fast, in degrees. */
  lean?: number;
  /** Move the rows with the wheel and trackpad (the wheel then stays inside). Dragging always works. */
  wheel?: boolean;
  /** Each tile's width, any CSS length. */
  tileWidth?: string;
  /** Laid over the rows, for a heading or a link. */
  children?: ReactNode;
  className?: string;
};

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** How far each picture reaches past the cut, in pixels, so its edge never shows. */
const BLEED = 12;

export function CounterStrips({
  top,
  bottom,
  angle = 9,
  band = 14,
  gap = 0,
  speed = 0.7,
  drift = 24,
  lean = 8,
  wheel = true,
  tileWidth = "clamp(10rem, 29vw, 28rem)",
  children,
  className,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const settings = useRef({ speed, drift, lean, wheel, angle, band });
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    settings.current = { speed, drift, lean, wheel, angle, band };
  });

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const [upper, lower] = [...el.querySelectorAll<HTMLElement>("[data-row]")];
    const tracks = [upper, lower].map((r) => r.querySelector<HTMLElement>("[data-track]")!);
    const state = {
      offset: 0,
      target: 0,
      dir: 1,
      skew: 0,
      lastScroll: window.scrollY,
      drag: null as null | { x: number; start: number; moved: boolean },
      visible: true,
    };

    let sets = [0, 0];
    let shape = "";
    const cut = { w: 0, h: 0, left: 0, right: 0, band: 0, slope: 0 };
    const room = (row: number, x: number) => {
      const at = cut.left + ((cut.right - cut.left) * Math.min(cut.w, Math.max(0, x))) / (cut.w || 1);
      return row === 0 ? at - cut.band / 2 : cut.h - at - cut.band / 2;
    };
    const least = [0, 0];
    let tiles: { row: number; left: number; width: number; media: HTMLElement; scale: number }[][] = [[], []];
    const layout = () => {
      const { angle, band } = settings.current;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const rise = (w / 2) * Math.tan((angle * Math.PI) / 180);
      const left = h / 2 - rise;
      const right = h / 2 + rise;
      const now = tracks.map((t) => (t.firstElementChild as HTMLElement | null)?.getBoundingClientRect().width ?? 0);
      const key = `${w}|${h}|${angle}|${band}|${tracks[0].children.length}|${tracks[1].children.length}`;
      if (key === shape && now[0] === sets[0] && now[1] === sets[1]) return;
      shape = key;
      sets = now;
      Object.assign(cut, { w, h, left, right, band, slope: Math.abs(Math.tan((angle * Math.PI) / 180)) });
      upper.style.clipPath = `polygon(0 0, 100% 0, 100% ${right - band / 2}px, 0 ${left - band / 2}px)`;
      lower.style.clipPath = `polygon(0 ${left + band / 2}px, 100% ${right + band / 2}px, 100% 100%, 0 100%)`;
      tracks[0].style.height = `${Math.max(left, right) - band / 2 + 80}px`;
      tracks[1].style.height = `${h - Math.min(left, right) - band / 2 + 80}px`;
      least[0] = Math.max(1, Math.min(left, right) - band / 2);
      least[1] = Math.max(1, h - Math.max(left, right) - band / 2);
      tiles = tracks.map((t, row) =>
        [...t.querySelectorAll<HTMLElement>("[data-tile]")].map((tile) => {
          const media = tile.querySelector<HTMLElement>("img,video")!;
          media.style.height = `${least[row]}px`;
          return { row, left: tile.offsetLeft, width: tile.offsetWidth, media, scale: 0 };
        }),
      );
    };
    layout();

    let against = 0;
    const push = (px: number) => {
      if (!px) return;
      state.target += px;
      if (Math.sign(px) === state.dir) against = 0;
      else if ((against += Math.abs(px)) > 40) {
        state.dir = Math.sign(px);
        against = 0;
      }
    };

    let then = performance.now();
    let frame = 0;
    const watched = el;
    let running = false;
    let onScreen = true;
    let quiet = performance.now() + 1500;
    const wake = () => {
      quiet = performance.now() + 1500;
      if (running || !onScreen) return;
      running = true;
      frame = requestAnimationFrame(tick);
    };
    const watch = new IntersectionObserver(
      ([e]) => {
        onScreen = e.isIntersecting;
        wake();
      },
      { rootMargin: "100px" },
    );
    watch.observe(watched);
    watched.addEventListener("pointermove", wake, { passive: true });
    watched.addEventListener("pointerdown", wake, { passive: true });
    watched.addEventListener("wheel", wake, { passive: true });
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", wake);
    const tick = (now: number) => {
      if (!onScreen || (reduced && now > quiet)) {
        running = false;
        return;
      }
      frame = requestAnimationFrame(tick);
      const dt = Math.min((now - then) / 1000, 0.1);
      then = now;
      const scrolled = window.scrollY - state.lastScroll;
      state.lastScroll = window.scrollY;
      if (!state.visible) return;
      const { speed, drift, lean } = settings.current;
      push(scrolled * speed);
      if (!state.drag && !reduced) state.target += drift * state.dir * dt;
      layout();

      const before = state.offset;
      state.offset += (state.target - state.offset) * (reduced ? 1 : 1 - Math.pow(0.9, dt * 60));
      const v = dt ? (state.offset - before) / dt : 0;

      const fast = Math.max(0, Math.abs(v) - drift * 2);
      const goal = reduced ? 0 : Math.sign(v) * Math.min(1, fast / 2000) * lean;
      state.skew += (goal - state.skew) * (1 - Math.pow(0.86, dt * 60));
      if (Math.abs(state.skew) < 0.005) state.skew = 0;

      const xs = [sets[0] ? -mod(state.offset, sets[0]) : 0, sets[1] ? mod(state.offset, sets[1]) - sets[1] : 0];
      tracks.forEach((t, row) => {
        if (!sets[row]) return;
        t.style.transform = `translate3d(${xs[row]}px, 0, 0) skewX(${state.skew}deg)`;
        const leanShift = Math.abs(Math.tan((state.skew * Math.PI) / 180));
        for (const tile of tiles[row]) {
          const start = xs[row] + tile.left;
          if (start + tile.width < -tile.width || start > cut.w + tile.width) continue;
          const deep = Math.max(room(row, start), room(row, start + tile.width));
          const scale = (deep + BLEED + leanShift * deep * cut.slope) / least[row];
          if (Math.abs(scale - tile.scale) < 0.0005) continue;
          tile.scale = scale;
          tile.media.style.transform = `scale(${scale})`;
        }
      });
    };
    wake();

    const onWheel = (e: WheelEvent) => {
      if (!settings.current.wheel) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1;
      const d = e.deltaY + e.deltaX;
      push(d * unit * settings.current.speed);
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      state.drag = { x: e.clientX, start: state.target, moved: false };
    };
    const onMove = (e: PointerEvent) => {
      const d = state.drag;
      if (!d) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 6) {
        d.moved = true;
        el.setPointerCapture(e.pointerId);
      }
      if (d.moved) push(d.start - dx - state.target);
    };
    const onUp = (e: PointerEvent) => {
      const d = state.drag;
      state.drag = null;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      if (d?.moved) el.addEventListener("click", (c) => c.preventDefault(), { capture: true, once: true });
    };

    const io = new IntersectionObserver(([entry]) => {
      state.visible = entry.isIntersecting;
      for (const v of el.querySelectorAll("video")) {
        if (entry.isIntersecting) v.play().catch(() => {});
        else v.pause();
      }
    });
    io.observe(el);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      watched.removeEventListener("pointermove", wake);
      watched.removeEventListener("pointerdown", wake);
      watched.removeEventListener("wheel", wake);
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
      io.disconnect();
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
  }, [reduced]);

  return (
    <div ref={root} data-lenis-prevent className={`relative isolate touch-pan-y overflow-hidden select-none ${className ?? ""}`}>
      <Row items={top} place="top" tileWidth={tileWidth} gap={gap} />
      <Row items={bottom} place="bottom" tileWidth={tileWidth} gap={gap} />
      {children && <div className="pointer-events-none absolute inset-0 z-30 [&_a,&_button]:pointer-events-auto">{children}</div>}
    </div>
  );
}

function Row({ items, place, tileWidth, gap }: { items: StripItem[]; place: "top" | "bottom"; tileWidth: string; gap: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(2);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const set = el.querySelector<HTMLElement>("[data-track] > *");
      if (!set?.offsetWidth) return;
      setCopies(Math.max(2, Math.ceil(el.offsetWidth / set.offsetWidth) + 1));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const bottom = place === "bottom";
  return (
    <div ref={box} data-row className="absolute inset-0">
      <div data-track className={`absolute left-0 flex w-max will-change-transform ${bottom ? "bottom-0 origin-bottom" : "top-0 origin-top"}`}>
        {Array.from({ length: copies }, (_, c) => (
          <div key={c} aria-hidden={c > 0 || undefined} className="flex h-full shrink-0">
            {items.map((it, i) => (
              <Tile key={i} item={it} bottom={bottom} width={tileWidth} gap={gap} hidden={c > 0} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Tile({ item: it, bottom, width, gap, hidden }: { item: StripItem; bottom: boolean; width: string; gap: number; hidden: boolean }) {
  const fit = `absolute left-1/2 w-full max-w-none -translate-x-1/2 object-cover object-top ${bottom ? "bottom-0 origin-bottom" : "top-0 origin-top"}`;
  const media = it.video ? (
    <video src={it.src} poster={it.poster} muted loop playsInline autoPlay preload="metadata" className={fit} />
  ) : (
    <img src={it.src} alt={hidden ? "" : (it.alt ?? it.title ?? "")} draggable={false} decoding="async" fetchPriority="low" className={fit} />
  );
  const label = (it.title || it.meta) && (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute left-3 rounded-[4px] border border-white/10 bg-obsidian/90 px-2.5 py-1.5 text-ivory opacity-0 backdrop-blur-md transition-opacity duration-300 ease-out group-hover:opacity-100 ${bottom ? "bottom-3" : "top-3"}`}
    >
      {it.title && <span className="block font-mono text-[11px] leading-[14px] font-semibold tracking-[0.06em] whitespace-nowrap uppercase">{it.title}</span>}
      {it.meta && <span className="mt-0.5 block font-mono text-[10px] leading-[12px] tracking-[0.08em] whitespace-nowrap text-brand-soft uppercase">{it.meta}</span>}
    </div>
  );
  const body = (
    <>
      {media}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-obsidian/20 transition-opacity duration-300 group-hover:opacity-0" />
      {label}
    </>
  );
  const props = { "data-tile": "", style: { width, marginRight: gap || -1 }, className: "group relative block h-full shrink-0 overflow-hidden bg-obsidian-2" };
  return it.href && !hidden ? (
    <a href={it.href} {...props} draggable={false} aria-label={it.title ?? it.alt}>
      {body}
    </a>
  ) : (
    <div {...props}>{body}</div>
  );
}

export default CounterStrips;
