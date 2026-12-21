import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { IoCheckmarkDoneOutline } from "react-icons/io5";
import pricingMobile from "../assets/webp/scrabble.webp";
import pricingTablet from "../assets/webp/pricing tablet.webp";
import pricingDesktop from "../assets/webp/pricing desktop.webp";
import dot from "../assets/webp/dot.webp";
import unlock from "../assets/webp/unlock frame.webp";
import babyIpad from "../assets/webp/Baby image ipad.webp";
import babyDesktop from "../assets/webp/Baby image desktop.webp";
import { useRefreshState } from "../layout/useRefreshState";

gsap.registerPlugin(ScrollTrigger);

type Billing = "monthly" | "annually";

const options: { value: Billing; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "annually", label: "Annually" },
];

const plans = [
  {
    name: "Starter Plan",
    description:
      "Perfect for individuals and small teams getting started with analytics.",
    price: "$0",
    note: "Always free",
    button: "Current Plan",
    popular: false,
    features: [
      "Basic analytics dashboard",
      "Limited data reports",
      "1 user account",
      "Basic insights",
      "Community support",
    ],
  },
  {
    name: "Pro",
    description:
      "For growing teams that need deeper insights and better reporting.",
    price: "$25",
    note: "Paid plan",
    button: "Go Pro",
    popular: true,
    features: [
      "Everything in Free",
      "Advanced analytics",
      "Unlimited reports",
      "Data export",
      "Up to 5 team members",
      "Priority support",
    ],
  },
  {
    name: "Enterprise",
    description:
      "Advanced solutions for businesses that need more control and flexibility.",
    price: "$50",
    note: "Paid plan",
    button: "Contact Sales",
    popular: false,
    features: [
      "Everything in Pro",
      "Custom dashboards",
      "Unlimited team members",
      "Advanced data integrations",
      "Dedicated account manager",
      "Premium support",
      "Real-time data monitoring and alerts",
      "Role-based access and permissions",
      "Custom API integrations",
    ],
  },
];

// Spaces in file names must be encoded inside srcSet
const toSrcSet = (url: string) => url.replace(/ /g, "%20");

const Pricing = () => {
  const [billing, setBilling] = useRefreshState<Billing>(
    "pricing-billing",
    "annually",
  );
  const pageRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Loading screen shown the moment "Get Started for Free" is clicked
  const [isLoading, setIsLoading] = useState(false);
  const loadingTimer = useRef<number>(0);

  const handleGetStarted = () => {
    if (isLoading) return; // ignore double clicks
    setIsLoading(true);

    // show the spinner screen briefly, then go to the home page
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

      // Header image
      gsap.from("[data-header]", {
        y: 40,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: trigger("[data-header]", "top 92%"),
      });

      // Intro block: billing toggle, heading and paragraph, one after another
      gsap.from("[data-intro] > *", {
        y: 30,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: trigger("[data-intro]"),
      });

      // Plan cards: cards that enter the screen together are staggered.
      // On phones (stacked) each card animates when it scrolls into view.
      gsap.set("[data-card]", { opacity: 0, y: 50 });
      ScrollTrigger.batch("[data-card]", {
        start: "top 88%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power3.out",
            stagger: 0.15,
            overwrite: true,
          }),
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
    <div
      ref={pageRef}
      className="geist relative isolate overflow-hidden bg-white"
    >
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

      {/* Dots behind the top of the page only */}
      <img
        src={dot}
        alt=""
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[291px] w-full object-cover object-top md:h-[576px] xl:h-[630px]"
      />

      {/* Header image */}
      <div data-header className="px-4 pt-7 md:px-8 md:pt-9 xl:pt-24">
        <picture>
          <source
            media="(min-width: 1280px)"
            srcSet={toSrcSet(pricingDesktop)}
          />
          <source media="(min-width: 768px)" srcSet={toSrcSet(pricingTablet)} />
          <img
            src={pricingMobile}
            alt="Letter tiles spelling PRICING on stacks of coins"
            className="mx-auto block h-[163px] w-full max-w-85.75 rounded-md object-cover md:h-[457px] md:max-w-[1200px] md:rounded-none xl:h-[570px] xl:rounded-2xl"
          />
        </picture>
      </div>

      {/* Intro and plan cards: stacked on phones, 3-column grid from 768px */}
      <section className="mx-auto flex max-w-[1264px] flex-col gap-6 px-4 pt-16 pb-10 md:grid md:grid-cols-3 md:items-stretch md:gap-y-0 md:px-8 md:pb-0 xl:pt-19">
        <div
          data-intro
          className="mx-auto mb-6 w-full max-w-85.75 md:col-span-3 md:mb-0 md:max-w-none md:pb-10"
        >
          <fieldset className="flex items-center gap-6">
            <legend className="sr-only">Billing period</legend>

            {options.map((option) => {
              const selected = billing === option.value;

              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-center ${
                    option.value === "monthly" ? "gap-4.5" : "gap-1"
                  }`}
                >
                  <input
                    type="radio"
                    name="billing"
                    value={option.value}
                    checked={selected}
                    onChange={() => setBilling(option.value)}
                    className="peer sr-only"
                  />

                  <span
                    aria-hidden="true"
                    className="flex size-[13px] shrink-0 items-center justify-center rounded-full border border-[#121212] peer-focus-visible:ring-2 peer-focus-visible:ring-[#1890FF]"
                  >
                    {selected && (
                      <span className="size-[7px] rounded-full bg-[#121212]" />
                    )}
                  </span>

                  <span
                    className={`text-[14px] font-medium leading-5 ${
                      selected ? "text-[#121212]" : "text-[#73818C]"
                    }`}
                  >
                    {option.label}
                  </span>

                  {option.value === "annually" && (
                    <span className="text-[14px] font-normal leading-5 text-[#121212]">
                      <span className="mx-1.5">-</span>
                      Unlimited
                    </span>
                  )}
                </label>
              );
            })}
          </fieldset>

          <h2 className="mt-6 text-[24px] font-medium leading-8 text-[#1A1A1A] md:mt-1.5 md:text-[32px] md:leading-10">
            Powerful Analytics. Fair Pricing.
          </h2>

          <p className="mt-1.5 text-[14px] font-normal leading-5.5 text-[#73818C] md:mt-2 md:max-w-[610px] xl:max-w-none">
            Get access to smart dashboards, real-time alerts, and intelligent
            insights at a price that makes sense for your team.
          </p>
        </div>

        {plans.map((plan) => (
          <article
            key={plan.name}
            data-card
            className="mx-auto flex w-full max-w-85.75 flex-col rounded-2xl bg-[#F8FAFC] p-6 md:max-w-none md:min-w-0 md:p-4 lg:p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-medium leading-4 text-[#121212]">
                {plan.name}
              </h3>

              {plan.popular && (
                <span className="-mt-2 rounded-md bg-[#E6F4FF] px-2 py-0.5 text-[10px] font-normal leading-4 text-[#1890FF]">
                  Most Popular
                </span>
              )}
            </div>

            <p className="mt-2 text-[14px] font-normal leading-5.5 text-[#73818C]">
              {plan.description}
            </p>

            <p className="mt-8 text-[12px] font-normal text-[#121212]">
              From{" "}
              <span className="text-[24px] font-semibold leading-7">
                {plan.price}/
              </span>
              month
            </p>

            <p className="mt-1.5 text-[12px] font-normal leading-4 text-[#73818C]">
              {plan.note}
            </p>

            <ul className="mt-6 mb-6 flex flex-col gap-4.5">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-center gap-1.25">
                  <IoCheckmarkDoneOutline
                    aria-hidden="true"
                    className="size-4 shrink-0 text-[#1890FF]"
                  />
                  <span className="text-[12px] font-normal leading-4.5 text-[#1A1A1A]">
                    {feature}
                  </span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              className={`mt-auto h-8 w-full shrink-0 cursor-pointer rounded-lg border px-3 text-[14px] font-normal ${
                plan.popular
                  ? "border-[#0050B3] bg-[#1890FF] text-white"
                  : "border-[#E7F0F8] text-[#121212]"
              }`}
            >
              {plan.button}
            </button>
          </article>
        ))}
      </section>

      {/* Call to action */}
      <div className="px-4 pb-18 md:px-8 md:pt-15 md:pb-24">
        <section
          data-cta
          className="relative isolate mx-auto mt-6 flex h-105 w-full max-w-85.75 flex-col justify-center overflow-hidden rounded-2xl bg-black px-7 shadow-[0_4px_4px_0_#040C4214] md:mt-0 md:max-w-[1200px] md:px-12.5"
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

export default Pricing;
