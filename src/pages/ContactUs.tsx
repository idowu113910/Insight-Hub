import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dot from "../assets/webp/dot.webp";
import contactMobile from "../assets/webp/contact us mobile.webp";
import contactTablet from "../assets/webp/contact us tablet.webp";
import contactDesktop from "../assets/webp/contact us desktop.webp";
import unlock from "../assets/webp/unlock frame.webp";
import babyIpad from "../assets/webp/Baby image ipad.webp";
import babyDesktop from "../assets/webp/Baby image desktop.webp";

gsap.registerPlugin(ScrollTrigger);

const fields = [
  {
    id: "name",
    label: "Name",
    type: "text",
    placeholder: "John Doe",
    autoComplete: "name",
  },
  {
    id: "email",
    label: "Email",
    type: "email",
    placeholder: "Email Address",
    autoComplete: "email",
  },
  {
    id: "phone",
    label: "Phone Number",
    type: "tel",
    placeholder: "09012345678",
    autoComplete: "tel",
  },
];

const inputStyle =
  "w-full rounded-2xl bg-white px-6 text-[14px] text-[#121212] placeholder:text-[#C4CBD3] shadow-[0_4px_4px_0_#040C4214] outline-none focus-visible:ring-2 focus-visible:ring-[#1890FF]";

const ContactUs = () => {
  const pageRef = useRef<HTMLDivElement>(null);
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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Send the form data to your backend or form service here
  };

  // ---- GSAP scroll-trigger animations ----
  // useLayoutEffect sets the hidden start state before the browser paints,
  // so there is no flash of unanimated content.
  useLayoutEffect(() => {
    const mm = gsap.matchMedia(pageRef.current ?? undefined);

    // Skipped entirely for people who prefer reduced motion
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const trigger = (el: string, start = "top 85%") => ({
        trigger: el,
        start,
        once: true, // each element animates a single time
      });

      // Hero: heading, paragraph and image come in one after another
      gsap.from("[data-hero-item]", {
        y: 40,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.15,
        scrollTrigger: trigger("[data-hero]", "top 92%"),
      });

      // Form: each field, then the button, slides in with a short stagger
      gsap.from("[data-field]", {
        y: 30,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: trigger("[data-form]", "top 85%"),
      });

      // Call-to-action card, then its text and button
      gsap.from("[data-cta]", {
        y: 50,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: trigger("[data-cta]", "top 90%"),
      });

      gsap.from("[data-cta-item]", {
        y: 24,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
        stagger: 0.12,
        delay: 0.2,
        scrollTrigger: trigger("[data-cta]", "top 75%"),
      });
    });

    // Removes every tween and ScrollTrigger this effect created
    return () => mm.revert();
  }, []);

  return (
    <div ref={pageRef} className="geist bg-white">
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
      <section
        data-hero
        className="relative isolate overflow-hidden px-4 pt-7 pb-8 md:px-8 md:pt-9 xl:pt-25"
      >
        <img
          src={dot}
          alt=""
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover object-top"
        />

        <div className="text-center">
          <h1
            data-hero-item
            className="mx-auto max-w-85.75 text-[min(52px,13.8vw)] font-normal leading-[1.15] tracking-tight text-[#121212] sm:max-w-none md:text-[64px] md:leading-[1.2]"
          >
            We’re Here to Help
          </h1>

          <p
            data-hero-item
            className="mx-auto mt-4 max-w-80 text-[14px] font-normal leading-5 text-[#73818C] sm:max-w-none"
          >
            Whether you need support, a demo, or more information, we’re ready
            to assist you.
          </p>
        </div>

        <picture>
          <source
            media="(min-width: 1280px)"
            srcSet={contactDesktop.replace(/ /g, "%20")}
          />
          <source
            media="(min-width: 640px)"
            srcSet={contactTablet.replace(/ /g, "%20")}
          />
          <img
            data-hero-item
            src={contactMobile}
            alt="Blue Contact Us key on a keyboard"
            className="mx-auto mt-10 block h-auto w-full max-w-85.75 rounded-md object-cover sm:h-60 sm:max-w-[1200px] sm:rounded-2xl md:h-[344px]"
          />
        </picture>
      </section>

      {/* Contact form */}
      <section className="px-4 pt-8">
        <form
          data-form
          onSubmit={handleSubmit}
          className="mx-auto flex w-full max-w-85.75 flex-col sm:max-w-[668px]"
        >
          <div className="flex flex-col gap-4">
            {fields.map((field) => (
              <div key={field.id} data-field className="flex flex-col gap-4">
                <label
                  htmlFor={field.id}
                  className="text-[14px] font-medium leading-5 text-[#121212]"
                >
                  {field.label}
                </label>
                <input
                  id={field.id}
                  name={field.id}
                  type={field.type}
                  placeholder={field.placeholder}
                  autoComplete={field.autoComplete}
                  required={field.id !== "phone"}
                  className={`h-14 ${inputStyle}`}
                />
              </div>
            ))}

            <div data-field className="flex flex-col gap-4">
              <label
                htmlFor="message"
                className="text-[14px] font-medium leading-5 text-[#121212]"
              >
                Message
              </label>
              <textarea
                id="message"
                name="message"
                placeholder="Write message"
                required
                className={`h-43.5 resize-none py-4 ${inputStyle}`}
              />
            </div>
          </div>

          <button
            data-field
            type="submit"
            className="mt-4 h-8 w-full cursor-pointer rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 text-[14px] font-normal text-white"
          >
            Send Message
          </button>
        </form>
      </section>

      {/* Call to action */}
      <div className="px-4 pt-15 pb-18 md:px-8 md:pb-24">
        <section
          data-cta
          className="relative isolate mx-auto flex h-105 w-full max-w-85.75 flex-col justify-center overflow-hidden rounded-2xl bg-black px-7 shadow-[0_4px_4px_0_#040C4214] sm:max-w-[1200px] md:px-12.5"
        >
          <img
            src={unlock}
            alt=""
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />

          {/* Illustration: iPad version from 768px, desktop version from 1280px */}
          <picture>
            <source
              media="(min-width: 1280px)"
              srcSet={babyDesktop.replace(/ /g, "%20")}
            />
            <img
              src={babyIpad}
              alt=""
              className="pointer-events-none absolute right-0 bottom-0 -z-10 hidden h-auto w-[488px] max-w-full md:block xl:right-[3px] xl:w-[725px]"
            />
          </picture>

          <h2
            data-cta-item
            className="max-w-[500px] text-[24px] font-medium leading-tight text-white md:text-[32px] md:leading-[37px]"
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
            className="mt-6 h-8 w-fit cursor-pointer whitespace-nowrap rounded-lg border border-[#E7F0F8] bg-white px-3 text-[14px] font-normal text-[#1A1A1A] disabled:cursor-not-allowed"
          >
            Get Started for Free
          </button>
        </section>
      </div>
    </div>
  );
};

export default ContactUs;
