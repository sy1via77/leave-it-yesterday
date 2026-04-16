"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import MapSection from "./map/MapSection";

export default function Home() {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [introProgress, setIntroProgress] = useState(0);
  const [introInteracted, setIntroInteracted] = useState(false);
  const [introClickRevealCount, setIntroClickRevealCount] = useState(0);
  const introRef = useRef<HTMLElement | null>(null);
  const mapRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      if (!introRef.current) {
        return;
      }

      const introTop = introRef.current.offsetTop;
      const introScrollable = Math.max(1, introRef.current.offsetHeight - window.innerHeight);
      const progress = (window.scrollY - introTop) / introScrollable;
      const next = Math.max(0, Math.min(1, progress));

      setIntroProgress(next);
      if (next > 0.01) {
        setIntroInteracted(true);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleEnterMap = () => {
    introRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleScrollToMap = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    mapRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleIntroAdvance = () => {
    setIntroInteracted(true);
    setIntroClickRevealCount((prev) => {
      const scrollRevealedCount = getRevealedCountFromProgress(introProgress);
      const merged = Math.max(prev, scrollRevealedCount);
      if (merged >= 4) {
        return merged;
      }
      return merged + 1;
    });
    if (introProgress < 0.14) {
      window.scrollBy({ top: window.innerHeight * 0.2, behavior: "smooth" });
    }
  };

  const getRevealedCountFromProgress = (progress: number) => {
    if (progress >= 0.78) return 4;
    if (progress >= 0.6) return 3;
    if (progress >= 0.44) return 2;
    if (progress >= 0.28) return 1;
    return 0;
  };

  const stageProgress = (start: number, end: number) => {
    const raw = (introProgress - start) / (end - start);
    return Math.max(0, Math.min(1, raw));
  };

  const eased = (value: number) => 1 - Math.pow(1 - value, 3);

  const scrollBlockOne = eased(stageProgress(0.28, 0.46));
  const scrollBlockTwo = eased(stageProgress(0.44, 0.62));
  const scrollBlockThree = eased(stageProgress(0.6, 0.78));
  const scrollCtaReveal = eased(stageProgress(0.78, 0.95));
  const scrollRevealCount = getRevealedCountFromProgress(introProgress);
  const mergedRevealCount = Math.max(scrollRevealCount, introClickRevealCount);
  const blockOne = Math.max(scrollBlockOne, mergedRevealCount >= 1 ? 1 : 0);
  const blockTwo = Math.max(scrollBlockTwo, mergedRevealCount >= 2 ? 1 : 0);
  const blockThree = Math.max(scrollBlockThree, mergedRevealCount >= 3 ? 1 : 0);
  const ctaReveal = Math.max(scrollCtaReveal, mergedRevealCount >= 4 ? 1 : 0);

  const handleMouseMove = (event: MouseEvent<HTMLElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const normX = (event.clientX - bounds.left) / bounds.width - 0.5;
    const normY = (event.clientY - bounds.top) / bounds.height - 0.5;

    setParallax({
      x: Math.max(-0.5, Math.min(0.5, normX)),
      y: Math.max(-0.5, Math.min(0.5, normY)),
    });
  };

  return (
    <main className="storyPage">
      <section
        className="storyHero"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      >
        <div
          className="storyHero__bgLayer"
          style={{
            transform: `translate3d(${parallax.x * 4}px, ${parallax.y * 4}px, 0)`,
          }}
        >
          <div className="storyHero__bgBreathe">
            <Image
              src="/images/full.png"
              alt=""
              fill
              priority
              quality={100}
              sizes="100vw"
              className="storyHero__bgImage"
            />
          </div>
        </div>

        <div className="storyHero__overlay" />

        <div className="storyHero__content">
          <h1 className="storyHero__title">轻于昨日</h1>
          <p className="storyHero__subtitle">Leave it in yesterday.</p>
          <div className="storyHero__actions">
            <button type="button" onClick={handleEnterMap} className="storyHero__button" aria-label="进入轻量地图">
              <svg className="storyHero__arrowIcon" viewBox="0 0 24 24" aria-hidden>
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
          </div>
        </div>
      </section>

      <section ref={introRef} className="introStage" aria-label="intro section">
        <div className="introStage__sticky" onClick={handleIntroAdvance}>
          <div className="introStage__bgLayer">
            <div className="introStage__bgBreathe">
              <Image
                src="/images/intro.png"
                alt=""
                fill
                priority
                quality={100}
                sizes="100vw"
                className="introStage__bgImage"
              />
            </div>
          </div>
          <div className="introStage__overlay" />

          <div className="introStage__scene">
            <section
              className="introStage__titleWrap"
            >
              <h2 className="introStage__title">那些掠过校园的，轻盈的瞬间。</h2>
            </section>

            <div className="introStage__blocksStack">
              <article
                className="introStage__block introStage__block--emphasized"
                style={{ opacity: blockOne, transform: `translateY(${(1 - blockOne) * 16}px)` }}
              >
                <h3 className="introStage__blockLabel">理念</h3>
                <p className="introStage__blockText">
                  “轻”，不是做得更多，而是减少不必要的重量
                </p>
              </article>

              <article
                className="introStage__block"
                style={{ opacity: blockTwo, transform: `translateY(${(1 - blockTwo) * 16}px)` }}
              >
                <h3 className="introStage__blockLabel">收集</h3>
                <p className="introStage__blockText">
                  在校园的不同点位，完成一次简单的“减法行动”：
                  <br />
                  少用、少占、少打扰。
                </p>
              </article>

              <article
                className="introStage__block"
                style={{ opacity: blockThree, transform: `translateY(${(1 - blockThree) * 16}px)` }}
              >
                <h3 className="introStage__blockLabel">汇流</h3>
                <p className="introStage__blockText">
                  完成后留下记录，这些行动会汇聚成一张不断变化的校园“轻量地图”。
                </p>
              </article>
            </div>

            <footer
              className="introStage__footer"
              style={{ opacity: ctaReveal, transform: `translateY(${(1 - ctaReveal) * 18}px)` }}
            >
              <button type="button" onClick={handleScrollToMap} className="introStage__actionButton">
                <span className="introStage__actionLabel">开始减法行动</span>
                <span className="introStage__actionLine" />
              </button>
            </footer>

            {!introInteracted && (
              <div className="introStage__hint" aria-hidden>
                滚动或点击继续
              </div>
            )}
          </div>
        </div>
      </section>

      <section ref={mapRef} aria-label="map section">
        <MapSection />
      </section>

      <style jsx>{`
        @font-face {
          font-family: "IntroMingArt";
          src: url("/fonts/SrcMingItalXb.beta-2%20%E6%BA%90%E6%84%8F%E6%98%8E%E4%BD%93%20%E7%89%B9%E7%B2%97%E5%86%99%E6%84%8F.ttf")
            format("truetype");
          font-display: swap;
        }

        .storyPage {
          scroll-behavior: smooth;
        }

        .storyHero {
          position: relative;
          min-height: 100vh;
          width: 100%;
          overflow: hidden;
          background: #07120c;
          z-index: 2;
        }

        .storyHero__bgLayer {
          position: absolute;
          inset: -1.5%;
          z-index: 1;
          transition: transform 360ms cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform;
        }

        .storyHero__bgBreathe {
          position: relative;
          height: 100%;
          width: 100%;
          animation: storyHeroBreathe 22s linear infinite alternate;
        }

        .storyHero__bgImage {
          object-fit: cover;
          object-position: center;
          user-select: none;
        }

        .storyHero__overlay {
          position: absolute;
          inset: 0;
          z-index: 2;
          pointer-events: none;
          background: radial-gradient(
            circle at 50% 45%,
            rgba(7, 18, 12, 0.16) 8%,
            rgba(7, 18, 12, 0.28) 100%
          );
        }

        .storyHero__content {
          position: relative;
          z-index: 30;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          max-width: min(92vw, 980px);
          margin-inline: auto;
          padding: 8vh 2rem 2vh;
          isolation: isolate;
          font-weight: 600;
        }

        .storyHero__title {
          margin: 0 0 2.9rem;
          color: rgba(237, 245, 239, 0.96);
          font-size: var(--type-hero-title);
          font-weight: 680;
          letter-spacing: 0.18em;
          line-height: 1.22;
          text-indent: 0.18em;
          opacity: 0;
          animation: storyHeroReveal 2.6s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
          animation-delay: 0.35s;
          text-shadow:
            0 3px 10px rgba(4, 12, 8, 0.36),
            0 0 1px rgba(8, 17, 12, 0.32);
        }

        .storyHero__subtitle {
          margin: 0 0 5.2rem;
          color: rgba(255, 255, 255, 0.9);
          font-size: var(--type-hero-subtitle);
          font-weight: 550;
          line-height: 1.45;
          letter-spacing: 0.03em;
          text-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
          opacity: 0;
          animation: storyHeroReveal 2.6s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
          animation-delay: 0.95s;
        }

        .storyHero__actions {
          position: relative;
          z-index: 60;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: storyHeroGentleFloat 5s ease-in-out infinite;
          will-change: transform;
        }

        .storyHero__button {
          position: relative;
          z-index: 20;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: clamp(96px, 10vw, 120px);
          height: clamp(72px, 8vw, 96px);
          text-decoration: none;
          cursor: pointer;
          outline: none;
          border: none;
          background: transparent;
          box-shadow: none;
          transition: transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
        }

        .storyHero__arrowIcon {
          width: clamp(48px, 5.6vw, 64px);
          height: clamp(48px, 5.6vw, 64px);
          fill: none;
          stroke: rgba(255, 255, 255, 0.9);
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
          animation: storyHeroHintScroll 3s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.08));
          position: relative;
          z-index: 2;
          pointer-events: none;
        }

        .storyHero__button:hover {
          transform: scale(1.04);
        }

        .storyHero__button:active {
          transform: scale(0.96);
          transition: transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
        }

        .storyHero__button:focus-visible {
          outline: 2px solid rgba(239, 248, 242, 0.65);
          outline-offset: 2px;
        }

        .introStage {
          position: relative;
          min-height: 360vh;
          z-index: 3;
        }

        .introStage__sticky {
          position: sticky;
          top: 0;
          height: 100vh;
          overflow: hidden;
          cursor: default;
        }

        .introStage__bgLayer {
          position: absolute;
          inset: -1.5%;
          z-index: 1;
        }

        .introStage__bgBreathe {
          position: relative;
          height: 100%;
          width: 100%;
          animation: storyHeroBreathe 22s linear infinite alternate;
        }

        .introStage__bgImage {
          object-fit: cover;
          object-position: center;
          user-select: none;
        }

        .introStage__overlay {
          position: absolute;
          inset: 0;
          z-index: 2;
          pointer-events: none;
          background: radial-gradient(
            circle at 50% 46%,
            rgba(7, 18, 12, 0.1) 0%,
            rgba(7, 18, 12, 0.32) 100%
          );
        }

        .introStage__scene {
          position: relative;
          z-index: 30;
          height: 100%;
          width: min(100%, 860px);
          margin-inline: auto;
          padding: 12vh 2rem 9vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          font-family: "IntroMingArt", serif;
          text-shadow:
            0 2px 8px rgba(0, 0, 0, 0.3),
            0 1px 2px rgba(0, 0, 0, 0.2);
        }

        .introStage__titleWrap {
          margin-bottom: 2.4rem;
          transition: transform 280ms ease-out, opacity 280ms ease-out;
        }

        .introStage__title {
          margin: 0;
          font-family: "IntroMingArt", serif;
          font-size: clamp(1.2rem, 3.5vw, 1.56rem);
          font-weight: 400;
          letter-spacing: 0.2em;
          line-height: 1.58;
          color: rgba(255, 255, 255, 0.98);
        }

        .introStage__blocksStack {
          display: flex;
          flex-direction: column;
          gap: 1.7rem;
          width: 100%;
          max-width: 680px;
          transition: transform 280ms ease-out;
        }

        .introStage__block {
          display: flex;
          flex-direction: column;
          align-items: center;
          transition: opacity 460ms ease-out, transform 460ms ease-out;
          will-change: opacity, transform;
        }

        .introStage__blockLabel {
          margin: 0 0 0.44rem;
          font-family: "IntroMingArt", serif;
          font-size: 14px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.42em;
          color: rgba(255, 255, 255, 0.98);
        }

        .introStage__blockText {
          margin: 0;
          max-width: 620px;
          font-family: "IntroMingArt", serif;
          font-size: clamp(0.93rem, 1.2vw, 1rem);
          font-weight: 400;
          line-height: 1.72;
          color: rgba(255, 255, 255, 0.96);
        }

        .introStage__block--emphasized .introStage__blockText {
          font-size: clamp(1rem, 1.35vw, 1.08rem);
          color: rgba(255, 255, 255, 0.98);
        }

        .introStage__footer {
          margin-top: 2.5rem;
          width: 100%;
          display: flex;
          justify-content: center;
          transition: opacity 460ms ease-out, transform 460ms ease-out;
          will-change: opacity, transform;
        }

        .introStage__actionButton {
          background: none;
          border: none;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          text-decoration: none;
          color: inherit;
          transition: all 0.5s ease;
          padding: 0;
        }

        .introStage__actionLabel {
          font-family: "IntroMingArt", serif;
          font-size: 14px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.48em;
          color: rgba(255, 255, 255, 0.98);
          margin-bottom: 0.75rem;
          transition: color 0.5s ease;
          white-space: nowrap;
          display: block;
          width: 100%;
        }

        .introStage__actionLine {
          width: 1px;
          height: 36px;
          background-color: rgba(255, 255, 255, 0.92);
          transition: height 0.7s ease, background-color 0.7s ease;
        }

        .introStage__actionButton:hover .introStage__actionLabel {
          color: #ffffff;
        }

        .introStage__actionButton:hover .introStage__actionLine {
          height: 50px;
          background-color: #ffffff;
        }

        .introStage__hint {
          position: absolute;
          bottom: 1.6rem;
          left: 50%;
          transform: translateX(-50%);
          font-family: "IntroMingArt", serif;
          font-size: 10px;
          letter-spacing: 0.28em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.95);
          opacity: 1;
          animation: introHintPulse 2.2s ease-in-out infinite;
          pointer-events: none;
        }

        @keyframes introHintPulse {
          0%,
          100% {
            opacity: 0.35;
            transform: translate(-50%, 0);
          }
          50% {
            opacity: 0.78;
            transform: translate(-50%, 4px);
          }
        }

        @media (max-width: 768px) {
          .introStage {
            min-height: 340vh;
          }

          .introStage__scene {
            padding: 10vh 1.2rem 8vh;
          }

          .introStage__blockText br {
            display: none;
          }
        }

        @keyframes storyHeroBreathe {
          0% {
            transform: scale(1) translate3d(0, 0, 0);
          }
          100% {
            transform: scale(1.03) translate3d(0.4%, 0.5%, 0);
          }
        }

        @keyframes storyHeroReveal {
          0% {
            opacity: 0;
            transform: translateY(18px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes storyHeroGentleFloat {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-6px);
          }
        }

        @keyframes storyHeroHintScroll {
          0%,
          100% {
            transform: translateY(-3px);
            opacity: 0.6;
          }
          50% {
            transform: translateY(4px);
            opacity: 1;
          }
        }

      `}</style>
    </main>
  );
}
