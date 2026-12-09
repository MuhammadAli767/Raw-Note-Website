"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Button } from "@/components/ui/button";
import styles from "./hero-carousel.module.css";

export type HeroSlide = {
  slug: string;
  name: string;
  family?: string;
  image: string;
  thumbnail: string;
  wide: boolean;
  tone: string;
  accent: string;
};

const interval = 5200;

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [selection, setSelection] = useState({ slug: slides[0].slug, direction: 1 });
  const [playback, setPlayback] = useState<boolean | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [hovered, setHovered] = useState(false);
  const touch = useRef<{ id: number; x: number; y: number } | null>(null);

  const index = Math.max(slides.findIndex(item => item.slug === selection.slug), 0);
  const slide = slides[index];
  const multiple = slides.length > 1;
  const wantsPlayback = multiple && (playback ?? !reducedMotion);
  const isPlaying = wantsPlayback && pageVisible && !hovered;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(motion.matches);
    const syncVisibility = () => setPageVisible(!document.hidden);
    syncMotion();
    syncVisibility();
    motion.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      motion.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(() => {
      setSelection({ slug: slides[(index + 1) % slides.length].slug, direction: 1 });
    }, interval);
    return () => window.clearTimeout(timer);
  }, [index, isPlaying, slides]);

  function step(direction: number) {
    const next = (index + direction + slides.length) % slides.length;
    setSelection({ slug: slides[next].slug, direction });
  }

  function rememberTouch(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || event.pointerType !== "touch" ||
        (event.target instanceof Element && event.target.closest("a, button"))) return;
    touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function finishTouch(event: PointerEvent<HTMLElement>) {
    const start = touch.current;
    if (!start || event.pointerId !== start.id) return;
    touch.current = null;
    const horizontal = event.clientX - start.x;
    const vertical = event.clientY - start.y;
    if (multiple && Math.abs(horizontal) > 45 && Math.abs(horizontal) > Math.abs(vertical) * 1.25) {
      step(horizontal < 0 ? 1 : -1);
    }
  }

  return (
    <section
      className={styles.carousel}
      aria-labelledby="hero-heading"
      aria-roledescription="carousel"
      data-playing={isPlaying}
      style={{ "--hero-tone": slide.tone, "--hero-accent": slide.accent, "--hero-offset": selection.direction * 21 + "px" } as CSSProperties}
      onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={event => { if (event.pointerType === "mouse") setHovered(false); }}
      onPointerDown={rememberTouch}
      onPointerUp={finishTouch}
      onPointerCancel={() => { touch.current = null; }}
      onFocusCapture={event => { if (multiple && event.target.matches(":focus-visible")) setPlayback(false); }}
      onKeyDown={event => {
        if (!multiple || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        setPlayback(false);
        step(event.key === "ArrowRight" ? 1 : -1);
      }}
    >
      <div className={styles.stage} aria-hidden="true">
        {slides.map((item, i) => (
          <div
            key={item.slug}
            className={styles.scene}
            data-active={i === index}
            style={{ "--scene-tone": item.tone, "--scene-accent": item.accent } as CSSProperties}
          >
            <div className={styles.scenePicture} data-wide={item.wide}>
              <Image
                className={styles.sceneImage}
                src={item.image}
                alt=""
                fill
                preload={i === 0}
                fetchPriority={i === 0 ? undefined : "low"}
                sizes="(max-width: 740px) 100vw, (max-width: 1100px) 90vw, 76vw"
              />
            </div>
            <div className={styles.motes}><i /><i /><i /></div>
          </div>
        ))}
      </div>
      <div className={"wrap " + styles.main}>
        <div className={styles.copy}>
          <h1 id="hero-heading" className="eyebrow eyebrow-line">Your scent. Your signature.</h1>
          <div className={styles.caption} aria-live={wantsPlayback ? "off" : "polite"} aria-atomic="true">
            <div className={styles.captionReveal} key={slide.slug}>
              <h2>{slide.name}</h2>
              {slide.family && <p className={styles.family}>{slide.family} fragrance</p>}
            </div>
          </div>
          <div className={styles.actions}>
            <Button asChild><Link href={"/product/" + slide.slug} aria-label={"Discover " + slide.name}>Discover fragrance<ArrowRight size={16}/></Link></Button>
            <Button asChild variant="outline"><Link href="/collection">Explore collection</Link></Button>
          </div>
        </div>
      </div>
      {multiple && (
        <div className={styles.controlBar}>
          <div className={"wrap " + styles.controls}>
            <span className={styles.count} aria-hidden="true">
              <strong>{String(index + 1).padStart(2, "0")}</strong><span>/</span>{String(slides.length).padStart(2, "0")}
            </span>
            <div className={styles.selectors} role="group" aria-label="Choose a fragrance">
              {slides.map((item, i) => (
                <button
                  type="button"
                  key={item.slug}
                  className={styles.selector}
                  aria-label={"Show " + item.name}
                  title={item.name}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => setSelection({ slug: item.slug, direction: i < index ? -1 : 1 })}
                >
                  <Image src={item.thumbnail} alt="" fill sizes="(max-width: 740px) 44px, 52px"/>
                </button>
              ))}
            </div>
            <div className={styles.arrows} role="group" aria-label="Slideshow controls">
              <button type="button" onClick={() => step(-1)} aria-label="Previous fragrance"><ArrowLeft size={17}/></button>
              <button type="button" onClick={() => setPlayback(!wantsPlayback)} aria-label={wantsPlayback ? "Pause slideshow" : "Play slideshow"}>
                {wantsPlayback ? <Pause size={15}/> : <Play size={15}/>}
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next fragrance"><ArrowRight size={17}/></button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}


