import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dot from "../assets/webp/dot.webp";
import featMobile from "../assets/webp/features.webp";
import featTablet from "../assets/webp/features tablet.webp";
import featDesktop from "../assets/webp/features desktop.webp";
import ipadMobile from "../assets/webp/ipad.webp";
import ipadTablet from "../assets/webp/ipad phone features.webp";
import ipadDesktop from "../assets/webp/ipad desktop.webp";
import unlock from "../assets/webp/unlock frame.webp";
import babyIpad from "../assets/webp/Baby image ipad.webp";
import babyDesktop from "../assets/webp/Baby image desktop.webp";
import bell from "../assets/notification.svg";
import people from "../assets/people.svg";
import link from "../assets/link.svg";
import trend from "../assets/trend.svg";
import report from "../assets/report.svg";
import ana from "../assets/analytics.svg";
import dot2 from "../assets/dot desktop.svg";

gsap.registerPlugin(ScrollTrigger);

// Spaces in file names must be encoded inside srcSet
const toSrcSet = (url: string) => url.replace(/ /g, "%20");

const Features = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Loading screen shown the moment "Get Started for Free" is clicked
  const [isLoading, setIsLoading] = useState(false);
  const loadingTimer = useRef<number>(0);

  const handleGetStarted = () => {
    if (isLoading) return; // ignore double clicks
    setIsLoading(true);

    // show the spinner screen briefly, then go to the sign up page
    loadingTimer.current = window.setTimeout(() => {
      navigate("/signup");
      window.scrollTo(0, 0);
    }, 1500);
  };

  // Lock page scroll while the loading screen is up, and release it on leave
  useEffect(() => {
    document.body.style.overflow = isLoading ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isLoading]);

  // Cancel the pending navigation if the page is left early
  useEffect(() => {
    return () => window.clearTimeout(loadingTimer.current);
  }, []);

  // GSAP: animations that play when each part is scrolled to (skipped for
  // people who prefer reduced motion)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    // Only looks inside this page
    const q = (selector: string) =>
      gsap.utils.toArray<HTMLElement>(selector, root);
    const one = (selector: string) => root.querySelector<HTMLElement>(selector);

    const mm = gsap.matchMedia();

    // "desktop" and "mobile" together cover every screen width, so the
    // animations run on phones, tablets and desktops. (matchMedia only runs
    // the function when at least one of the conditions is true.)
    mm.add(
      {
        desktop: "(min-width: 1024px)",
        mobile: "(max-width: 1023.98px)",
        reduceMotion: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const { desktop, reduceMotion } = context.conditions as Record<
          string,
          boolean
        >;

        // People who prefer reduced motion see the page with no animation
        if (reduceMotion) return;

        // Plays once, when the element reaches this point of the screen. If it
        // is already on screen when the page opens, it plays straight away.
        const onEnter = (
          el: Element,
          start = "top 85%",
        ): ScrollTrigger.Vars => ({
          trigger: el,
          start,
          toggleActions: "play none none none",
        });

        // Hero: the heading, text and buttons rise in one after another
        gsap.from(q("[data-hero]"), {
          y: 40,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.12,
        });

        // Keyboard picture: tips up out of a 3D angle
        const keyboard = one("[data-keyboard]");
        if (keyboard) {
          gsap.fromTo(
            keyboard,
            {
              rotationX: 25,
              y: 60,
              opacity: 0,
              transformPerspective: 1200,
              transformOrigin: "50% 100%",
            },
            {
              rotationX: 0,
              y: 0,
              opacity: 1,
              duration: 1.2,
              ease: "power3.out",
              scrollTrigger: onEnter(keyboard, "top 92%"),
            },
          );
        }

        // Intro: the heading, then the line under it
        const intro = one("[data-intro]");
        if (intro) {
          gsap.from(Array.from(intro.children), {
            y: 30,
            opacity: 0,
            duration: 0.8,
            ease: "power3.out",
            stagger: 0.12,
            scrollTrigger: onEnter(intro, "top 85%"),
          });
        }

        // Dashboard picture: swings in from the side on desktop, rises on
        // phones and tablets (so nothing pushes the page sideways)
        const ipad = one("[data-ipad]");
        if (ipad) {
          gsap.fromTo(
            ipad,
            {
              rotationY: desktop ? -30 : 0,
              x: desktop ? -60 : 0,
              y: desktop ? 0 : 50,
              opacity: 0,
              transformPerspective: 1000,
              transformOrigin: "left center",
            },
            {
              rotationY: 0,
              x: 0,
              y: 0,
              opacity: 1,
              duration: 1.3,
              ease: "power3.out",
              scrollTrigger: onEnter(ipad, "top 88%"),
            },
          );
        }

        // Feature cards: flip up one after another
        const grid = one("[data-feature-grid]");
        if (grid) {
          gsap.from(q("[data-feature]"), {
            y: 60,
            opacity: 0,
            rotationX: -30,
            transformPerspective: 900,
            duration: 0.8,
            ease: "power3.out",
            stagger: 0.15,
            scrollTrigger: onEnter(grid, "top 85%"),
          });
        }

        // Call to action: the card rises in, then its text, then the baby
        // picture slides in from the right
        const cta = one("[data-cta]");
        if (cta) {
          gsap.from(cta, {
            y: 50,
            opacity: 0,
            scale: 0.96,
            duration: 1,
            ease: "power3.out",
            scrollTrigger: onEnter(cta, "top 88%"),
          });

          gsap.from(q("[data-cta-item]"), {
            y: 30,
            opacity: 0,
            duration: 0.8,
            ease: "power3.out",
            stagger: 0.12,
            delay: 0.3,
            scrollTrigger: onEnter(cta, "top 88%"),
          });

          const baby = one("[data-baby]");
          if (baby) {
            gsap.from(baby, {
              x: desktop ? 90 : 50,
              opacity: 0,
              duration: 1.2,
              ease: "power3.out",
              delay: 0.2,
              scrollTrigger: onEnter(cta, "top 80%"),
            });
          }
        }
      },
    );

    // Mouse tilt on the feature cards (only for devices with a real pointer)
    mm.add(
      "(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)",
      () => {
        const cards = q("[data-feature]");

        const cleanups = cards.map((card) => {
          const onMove = (e: PointerEvent) => {
            const r = card.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width - 0.5;
            const py = (e.clientY - r.top) / r.height - 0.5;
            gsap.to(card, {
              rotationY: px * 14,
              rotationX: -py * 14,
              transformPerspective: 800,
              duration: 0.4,
              ease: "power2.out",
              overwrite: "auto",
            });
          };
          const onLeave = () =>
            gsap.to(card, {
              rotationX: 0,
              rotationY: 0,
              duration: 0.5,
              ease: "power3.out",
              overwrite: "auto",
            });

          card.addEventListener("pointermove", onMove);
          card.addEventListener("pointerleave", onLeave);
          return () => {
            card.removeEventListener("pointermove", onMove);
            card.removeEventListener("pointerleave", onLeave);
          };
        });

        return () => cleanups.forEach((fn) => fn());
      },
    );

    // Pictures and fonts change the page height as they load, so recalculate
    // where each animation starts. This also covers arriving here from another
    // page through the navbar, where the browser's "load" event never fires
    // again. Several loads close together cause only one recalculation.
    let alive = true;
    let timer = 0;
    const refresh = () => {
      if (!alive) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    };

    const images = Array.from(root.querySelectorAll("img"));
    images.forEach((img) => {
      if (!img.complete) img.addEventListener("load", refresh, { once: true });
    });
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);
    // Turning the phone sideways changes the layout
    window.addEventListener("orientationchange", refresh);
    refresh();

    return () => {
      alive = false;
      window.clearTimeout(timer);
      images.forEach((img) => img.removeEventListener("load", refresh));
      window.removeEventListener("load", refresh);
      window.removeEventListener("orientationchange", refresh);
      mm.revert();
    };
  }, []);

  const features = [
    {
      title: "Real-Time Analytics",
      description:
        "Monitor your data as it happens with live dashboards that deliver instant visibility into performance and trends.",
      icon: ana,
    },
    {
      title: "Advanced Trend Detection",
      description:
        "Leverage predictive analytics to anticipate patterns, identify opportunities, and stay ahead of the competition.",
      icon: trend,
    },
    {
      title: "Smart Reporting",
      description:
        "Build personalized dashboards tailored to your goals, metrics, and workflow preferences.",
      icon: report,
    },
    {
      title: "Seamless Integrations",
      description:
        "Connect InsightsHub with your existing tools and platforms for a smooth, unified data experience.",
      icon: link,
    },
    {
      title: "Intelligent Alerts",
      description:
        "Receive intelligent notifications when key metrics change so you can act quickly and confidently.",
      icon: bell,
    },
    {
      title: "Team Collaboration",
      description:
        "Share insights, assign tasks, and collaborate seamlessly with your team in one centralized workspace.",
      icon: people,
    },
  ];

  return (
    <div ref={rootRef} className="geist bg-white">
      {/* Full-screen loading screen (shown after "Get Started for Free") */}
      {isLoading && (
        <div
          role="status"
          aria-live="assertive"
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-white"
        >
          <div className="size-12 animate-spin rounded-full border-4 border-[#E7F0F8] border-t-[#1890FF]" />
          <span className="sr-only">Loading, please wait</span>
        </div>
      )}

      {/* Hero */}
      <section className="relative isolate overflow-hidden px-4 pt-6 pb-4 md:px-8 md:pt-9 xl:pt-32">
        {/* Dotted background */}
        <picture>
          <source media="(min-width: 768px)" srcSet={toSrcSet(dot2)} />
          <img
            src={dot}
            alt=""
            className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover object-top lg:h-[calc(100%-360px)]"
          />
        </picture>

        <div className="flex flex-col items-center text-center">
          <h1
            data-hero
            className="max-w-85.75 text-[min(64px,13vw)] font-normal leading-[0.9375] tracking-tight text-[#121212] md:max-w-[960px] md:text-[64px] md:leading-[72px] xl:max-w-[1060px]"
          >
            Everything You Need to Unlock Your Data
            <span className="font-semibold md:font-normal">.</span>
          </h1>

          <p
            data-hero
            className="mt-4 w-full max-w-85.75 bg-white py-1 text-[14px] font-normal leading-4.5 text-[#73818C] md:max-w-[960px] md:bg-transparent md:py-0 md:leading-5"
          >
            From real-time analytics to collaborative dashboards, InsightsHub
            gives your team the clarity and control to make data-driven
            decisions effortlessly.
          </p>

          <div
            data-hero
            className="mt-3 flex flex-wrap items-center justify-center gap-5 bg-white p-2 md:mt-6 md:gap-4 md:bg-transparent md:p-0"
          >
            <button
              type="button"
              className="cursor-pointer rounded-lg border border-[#0050B3] bg-[#1890FF] px-3 py-1.25 text-[14px] font-normal text-white transition-colors duration-200 hover:bg-[#096DD9] focus-visible:bg-[#096DD9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1890FF]"
            >
              Start Free Trial
            </button>
            <button
              type="button"
              onClick={() => {
                navigate("/pricing");
                window.scrollTo(0, 0); // open the Pricing page from the top
              }}
              className="cursor-pointer rounded-lg border border-[#E7F0F8] bg-white px-3 py-1.25 text-[14px] font-normal text-[#121212] transition-colors duration-200 hover:border-[#1890FF] hover:text-[#1890FF] focus-visible:border-[#1890FF] focus-visible:text-[#1890FF] focus-visible:outline-none"
            >
              View pricing
            </button>
          </div>
        </div>

        {/* Features header image */}
        <picture>
          <source media="(min-width: 1280px)" srcSet={toSrcSet(featDesktop)} />
          <source media="(min-width: 768px)" srcSet={toSrcSet(featTablet)} />
          <img
            data-keyboard
            src={featMobile}
            alt="Keyboard with a backlit Features key"
            className="mx-auto mt-6 block h-auto w-full max-w-85.75 rounded-2xl object-cover md:mt-8 md:h-[344px] md:max-w-[1200px]"
          />
        </picture>
      </section>

      {/* Intro */}
      <section
        data-intro
        className="mx-auto mt-8 flex flex-col items-center gap-4 px-4 text-center md:mt-13 md:px-8"
      >
        <h2 className="w-full max-w-85.75 text-[24px] font-medium text-[#121212] md:max-w-none md:text-[32px] md:leading-10">
          Everything You Need in One Powerful Platform
        </h2>
        <p className="w-full max-w-85.75 text-[14px] font-normal leading-5 text-[#73818C] md:max-w-[940px]">
          From real-time analytics to advanced forecasting, InsightsHub equips
          your team with the tools to make smarter, faster decisions.
        </p>
      </section>

      {/* Dashboard image + feature cards: side by side from 1024px */}
      <div className="mx-auto mt-16 w-full max-w-[1264px] px-4 md:px-8 lg:flex lg:items-center lg:justify-between lg:gap-10">
        <picture className="block lg:w-[45.5%] lg:max-w-[437px] lg:shrink-0">
          <source media="(min-width: 1280px)" srcSet={toSrcSet(ipadDesktop)} />
          <source media="(min-width: 768px)" srcSet={toSrcSet(ipadTablet)} />
          <img
            data-ipad
            src={ipadMobile}
            alt="InsightsHub dashboard on a tablet"
            className="mx-auto block h-auto w-full max-w-[420px] md:max-w-[437px]"
          />
        </picture>

        <div
          data-feature-grid
          className="mt-16 flex flex-col gap-6 md:grid md:grid-cols-2 md:items-center md:gap-x-6 md:gap-y-7.5 lg:mt-0 lg:w-[43%] xl:w-[653px] xl:items-stretch"
        >
          {features.map((feature) => (
            <div
              key={feature.title}
              data-feature
              className="mx-auto w-full min-w-0 max-w-90 rounded-2xl border border-[#E7F0F8] bg-white p-4 shadow-[0_4px_4px_0_#040C4214] md:max-w-none"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[16px] font-medium leading-5 text-[#121212]">
                  {feature.title}
                </h3>
                <img src={feature.icon} alt="" className="size-6 shrink-0" />
              </div>

              <p className="mt-1 text-[14px] font-normal leading-5.5 text-[#73818C]">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Call to action */}
      <div className="px-4 pt-16 pb-18 md:px-8 md:pb-24">
        <section
          data-cta
          className="relative isolate mx-auto flex h-105 w-full max-w-85.75 flex-col justify-center overflow-hidden rounded-2xl bg-black px-7 shadow-[0_4px_4px_0_#040C4214] md:max-w-[1200px] md:px-12.5"
        >
          <img
            src={unlock}
            alt=""
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />

          {/* Baby image: iPad version from 768px, desktop version from 1280px */}
          <picture>
            <source
              media="(min-width: 1280px)"
              srcSet={toSrcSet(babyDesktop)}
            />
            <img
              data-baby
              src={babyIpad}
              alt=""
              className="pointer-events-none absolute right-0 bottom-0 -z-10 hidden h-auto w-[488px] max-w-full md:block xl:right-[3px] xl:w-[725px]"
            />
          </picture>

          <h2
            data-cta-item
            className="max-w-[500px] text-[24px] font-medium leading-tight text-white md:text-[32px] md:leading-10"
          >
            Start Unlocking Smarter Insights Today
          </h2>
          <p
            data-cta-item
            className="mt-3 text-[12px] font-normal leading-5 text-[#F1F4F8] md:text-[14px]"
          >
            Try InsightsHub free for 30 days. No credit card. No commitment.
          </p>

          <button
            data-cta-item
            type="button"
            onClick={handleGetStarted}
            disabled={isLoading}
            className="mt-6 inline-flex h-8 w-fit cursor-pointer items-center justify-center whitespace-nowrap rounded-lg border border-[#E7F0F8] bg-white px-3 text-[14px] font-normal text-[#1A1A1A] disabled:cursor-not-allowed"
          >
            Get Started for Free
          </button>
        </section>
      </div>
    </div>
  );
};

export default Features;
