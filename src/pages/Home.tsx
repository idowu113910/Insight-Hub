import dot from "../assets/dot.png";
import profile from "../assets/profile.svg";
import c2 from "../assets/chart 2.svg";
import dollar from "../assets/dollar sign.svg";
import laptop from "../assets/Gadgets.svg";
import laptop2 from "../assets/laptopp.svg";
import vol from "../assets/vol.svg";
import bulb from "../assets/bulb.svg";
import bell from "../assets/notification.svg";
import shield from "../assets/security.svg";
import box from "../assets/black box.svg";
import frank from "../assets/frank.svg";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import question from "../assets/question mark.svg";
import { GoPlus } from "react-icons/go";
import { GoX } from "react-icons/go";
import laptop3 from "../assets/laptop 3.svg";
import { useNavigate } from "react-router-dom";
import { useRefreshState } from "../layout/useRefreshState";

gsap.registerPlugin(ScrollTrigger);

const testimonials = [
  {
    quote:
      "InsightsHub helped us spot performance issues early and act before they became problems. The dashboards are clear, fast, and actually useful for decision-making.",
    name: "Frank Momiah",
    role: "Product Manager, ETAS",
    photo: frank,
  },
  // Placeholders: replace with real customer testimonials
  {
    quote:
      "] InsightHub brought our key metrics into one place, so we could catch unusual changes sooner. Setup was simple, the reports are easy to read, and our team makes decisions with more confidence.",
    name: "Steve Carpenter",
    role: "Branch Manager",
    photo: frank,
  },
  {
    quote:
      "[Sample] Before InsightHub, we spent hours pulling reports from different tools. Now the key numbers are in one dashboard, and our team can focus on acting on them.",
    name: "David Buthreny",
    role: "Peojwct Manager",
    photo: frank,
  },
  {
    quote:
      "[Sample] The alerts help us notice unusual activity quickly and look into it before it grows. It's become part of how we check performance every day.",
    name: "Akintunde Benjamin",
    role: "Secretary",
    photo: frank,
  },
];

const faqs = [
  {
    question: "What is InsightHub?",
    answer:
      "InsightHub is an analytics platform that helps you connect, analyze, and visualize data from multiple sources in real time so you can track performance, spot trends, and make better decisions faster.",
  },
  {
    question: "What data sources does InsightHub support?",
    answer:
      "InsightHub connects to databases, spreadsheets, cloud storage, marketing and sales tools, and popular business apps. You can also bring in custom data through our API or file uploads.",
  },
  {
    question: "Do I need technical knowledge to use InsightHub?",
    answer:
      "No. InsightHub is built with a simple drag-and-drop interface and ready-made templates, so anyone can create dashboards and reports without writing code.",
  },
  {
    question: "How secure is my data?",
    answer:
      "Your data is protected with end-to-end encryption, role-based access control, and regular security audits. We never share or sell your data to third parties.",
  },
  {
    question: "Can I see my data in real time?",
    answer:
      "Yes. InsightHub syncs with your connected sources continuously, so your dashboards and metrics update in real time as new data comes in.",
  },
  {
    question: "Can I export or share reports?",
    answer:
      "Absolutely. You can export reports as PDF, CSV, or Excel files, or share them with teammates and clients through secure links and scheduled email delivery.",
  },
  {
    question: "Is InsightHub suitable for small teams and large organizations?",
    answer:
      "Yes. InsightHub scales with you, offering simple setups for small teams and advanced permissions, integrations, and support for large organizations.",
  },
];

// The performance chart curves for tablet + desktop, taken straight from the
// design (drawn on an 800 x 350 canvas). The dashes of the blue line are part
// of DASH_D, so it is drawn as a plain stroke with no dash pattern.
const DARK_D =
  "M54.9 196.5L83.4 186.8C92.3 183.8 96.7 182.3 100.9 182.6C104.5 183 108.1 184.3 111 186.5C114.4 188.9 116.8 193 121.4 201.1L128.4 213.3C133.1 221.4 135.5 225.5 138.8 228C142.3 230.6 146.6 232 151 231.9C155.1 231.9 159.4 230 168 226.1C171.1 224.8 172.6 224.1 174.2 223.5C175.9 222.9 177.6 222.5 179.4 222.1C181 221.8 182.7 221.6 186 221.2L201.3 219.4C211.5 218.2 216.6 217.6 221.5 216.4C229.9 214.3 238 210.8 245.3 206.1C249.6 203.4 253.5 200.1 261.4 193.5C266.8 189 269.5 186.7 272.5 185C277.6 182 283.3 180.2 289.2 179.8C292.6 179.5 296.1 179.8 303.2 180.4L345 184.1C351.8 184.6 355.1 184.9 358.2 184.2C360.9 183.6 363.5 182.4 365.7 180.7C368.3 178.8 370.2 176 374.1 170.5L401.9 130.7C405.9 125 407.9 122.2 410.5 120.3C412.8 118.6 415.4 117.4 418.2 116.8C421.3 116.1 424.8 116.5 431.6 117.2L451.6 119.4C459 120.2 462.7 120.6 466.2 120.4C474.4 119.8 482.3 116.7 488.7 111.5C491.4 109.3 493.8 106.5 498.7 101C503.2 95.8 505.5 93.2 507.7 91.9C513.2 88.8 520 89.5 524.8 93.6C526.8 95.3 528.5 98.3 531.9 104.2L545.2 127.6C549 134.2 550.9 137.5 553.6 139.4C556 141.1 558.8 142.1 561.8 142.2C565.1 142.3 568.6 140.8 575.6 137.8L585.2 133.6C594.7 129.6 599.4 127.5 604.2 127.1C608.4 126.7 612.7 127.3 616.7 128.7C621.2 130.3 625.3 133.4 633.4 139.6L648.5 151.2C655.3 156.4 658.7 158.9 662.4 160C665.7 160.9 669.2 161 672.5 160.1C676.3 159.2 679.7 156.7 686.6 151.8L712.5 133.2C715 131.4 716.3 130.4 717.7 129.7C718.9 129.1 720.2 128.6 721.5 128.3C723 127.9 724.6 127.7 727.7 127.4L772 122.5";
const FILL_D =
  "M92.7 184.1L54.9 197V297H772V122.7L724.6 127.9C721.1 128.3 717.9 129.5 715.1 131.6L679.5 157.2C672.3 162.4 662.6 162.3 655.6 156.9L625.1 133.4C616.4 126.8 604.9 125.4 594.9 129.7L568.2 141.2C561.2 144.2 553 141.5 549.2 134.8L528.1 97.7C523 88.7 510.5 87.4 503.7 95.3L493.7 106.8C485.1 116.7 472.2 121.8 459.1 120.4L424.6 116.6C417.3 115.8 410.2 119 406 125L370.1 176.6C366 182.5 359.1 185.7 351.9 185.1L296.1 180.2C285.5 179.3 275 182.6 266.9 189.4L253.5 200.6C241.5 210.6 227 216.9 211.5 218.8L182.7 222.2C178.7 222.6 174.8 223.7 171.1 225.4L158.9 230.8C149.6 235 138.5 231.4 133.4 222.5L116.5 193C111.7 184.7 101.7 181 92.7 184.1Z";
const DASH_D =
  "M54.9 237.5L55.7 236.8M772 79.2L771 79.6M58.5 234L59.9 232.6M62.8 229.9L64.2 228.5M67.1 225.7L68.5 224.3M71.3 221.5L72.8 220.1M75.6 217.3L77.1 215.9M79.9 213.2L81.3 211.8M84.2 209L85.6 207.6M88.5 204.8L89.9 203.4M92.7 200.6L94.2 199.2M97 196.5L98.4 195.1M101.3 192.3L102 191.6C102.2 191.4 102.4 191.2 102.7 191M105.5 188.8C106.1 188.5 106.6 188.2 107.1 188M110.5 186.7C111 186.5 111.6 186.4 112.2 186.3M115.8 185.9C116.1 185.9 116.4 185.9 116.7 185.9L117.6 186M121.5 186.1L123.4 186.2M127.3 186.3L129.2 186.4M133 186.5L135 186.6M138.8 186.7L140.7 186.8M144.6 186.9L146.5 187M150.4 187.1L152.3 187.2M156.1 187.3L158.1 187.4M161.9 187.5L163.8 187.6M167.7 187.7L168.6 187.8L169.6 187.8M173.5 188.1L175.4 188.2M179.3 188.5L181.2 188.6M185 188.9L187 189M190.8 189.3L192.8 189.4M196.6 189.7L198.5 189.8M202.4 190.1L204.3 190.2M208.2 190.5L210.1 190.6M214 190.9L215.9 191M219.7 191.3L221.7 191.4M225.5 191.7L226.5 191.8C226.8 191.8 227.2 191.8 227.5 191.8M231.7 191.4C232.4 191.3 233 191.1 233.7 190.9M237.5 189.3C237.8 189.2 238.1 189 238.4 188.8L239.3 188.3M242.6 186.2L244.3 185.2M247.6 183.1L249.3 182.1M252.6 180L254.3 178.9M257.6 176.9L259.3 175.8M262.6 173.8L264.3 172.7M267.6 170.7L269.3 169.6M272.6 167.5L274.3 166.5M277.6 164.4L279.3 163.4M282.6 161.3L284.3 160.3M287.6 158.2L289.3 157.2M292.6 155.1L294.3 154.1M297.6 152L299.3 151M302.6 148.9L304.3 147.8M307.6 145.8L309.3 144.7M312.6 142.7L313.4 142.1C313.7 142 313.9 141.8 314.2 141.7M317.5 140.7C318.1 140.6 318.7 140.6 319.3 140.7M322.7 141.4C323.2 141.7 323.7 141.9 324.2 142.3M326.7 144.7C326.9 144.9 327.1 145.1 327.2 145.4L327.7 146.2M329.8 149.6L330.8 151.2M332.9 154.6L333.9 156.3M336 159.6L337 161.3M339.1 164.6L340.2 166.3M342.2 169.7L343.3 171.3M345.3 174.7L346.4 176.3M348.4 179.7L349.5 181.4M351.5 184.7L352.6 186.4M354.6 189.7L355.7 191.4M357.7 194.8L358.8 196.4M360.9 199.8L361.9 201.5M364 204.8L365 206.5M367.1 209.8L368.1 211.5M370.2 214.9L370.7 215.7C370.9 216 371.1 216.3 371.3 216.6M374 219.8C374.5 220.2 375.1 220.7 375.6 221.1M379.2 223.3C379.9 223.6 380.5 223.9 381.2 224.1M385.3 225C385.6 225.1 386 225.1 386.3 225.1L387.3 225.2M391.3 225.5L393.2 225.6M397.2 225.9L399.1 226M403.1 226.3L405 226.4M409 226.7L410.9 226.8M414.9 227.1L416.9 227.2M420.8 227.5L422.8 227.6M426.7 227.9L428.7 228M432.6 228.3L434.6 228.4M438.5 228.7L440.5 228.8M444.4 229.1L446.4 229.2M450.3 229.5L451.3 229.5C451.6 229.6 452 229.6 452.3 229.6M456.4 229.2C457.1 229.1 457.8 228.9 458.4 228.7M462.2 227.2C462.8 226.8 463.4 226.5 463.9 226.1M467.1 223.4C467.3 223.2 467.5 222.9 467.8 222.7L468.4 222M470.9 219.1L472.1 217.7M474.6 214.8L475.9 213.3M478.3 210.5L479.6 209M482.1 206.2L483.3 204.7M485.8 201.9L487 200.4M489.5 197.6L490.8 196.1M493.3 193.3L494.5 191.8M497 189L498.2 187.5M500.7 184.6L501.3 183.9C501.5 183.7 501.8 183.4 502 183.2M504.9 180.7C505.4 180.3 506 180 506.5 179.7M510 178.1C510.6 177.9 511.2 177.7 511.9 177.6M515.7 177C516.3 177 516.9 177 517.6 177.1M521.4 177.6C521.7 177.7 522 177.8 522.3 177.9L523.2 178.2M526.9 179.3L528.8 179.9M532.5 181L534.4 181.6M538.1 182.7L539.9 183.3M543.6 184.4L545.5 185M549.2 186.1L551.1 186.7M554.8 187.8L556.6 188.4M560.3 189.5L562.2 190.1M565.9 191.2L566.8 191.5C567.2 191.6 567.5 191.7 567.9 191.8M572 192.4C572.7 192.4 573.4 192.4 574.1 192.3M578.2 191.6C578.9 191.4 579.6 191.2 580.2 190.9M583.9 188.9C584.5 188.5 585.1 188.1 585.6 187.7M588.5 184.6C588.9 184.1 589.3 183.5 589.7 182.9M591.5 179.1C591.6 178.8 591.7 178.5 591.8 178.1L592.1 177.1M593.3 173.1L593.9 171.1M595.1 167.1L595.7 165.1M596.9 161.1L597.5 159.1M598.7 155.1L599.3 153.1M600.5 149.1L601.1 147.1M602.3 143.1L602.9 141.1M604.1 137.1L604.7 135.1M605.9 131.1L606.2 130.1C606.3 129.8 606.4 129.5 606.5 129.2M608.3 125.5C608.6 125 609 124.4 609.4 123.9M612.1 120.9C612.6 120.5 613.1 120 613.7 119.6M617.2 117.6C617.8 117.4 618.4 117.1 619.1 116.9M623 116C623.3 116 623.7 115.9 624 115.9L625 115.9M628.9 115.6L630.8 115.4M634.8 115.2L636.7 115M640.6 114.8L642.6 114.6M646.5 114.4L648.4 114.2M652.4 114L654.3 113.8M658.2 113.6L660.2 113.4M664.1 113.2L666.1 113M670 112.7L671.9 112.6M675.8 112.3L677.8 112.2M681.7 111.9L683.7 111.8M687.6 111.5L688.5 111.5C688.9 111.4 689.2 111.4 689.6 111.4M693.6 110.4C693.9 110.3 694.3 110.2 694.6 110.1L695.5 109.7M699.2 108.2L701 107.5M704.7 106L706.6 105.3M710.2 103.8L712.1 103.1M715.8 101.6L717.6 100.9M721.3 99.4L723.1 98.7M726.8 97.2L728.7 96.5M732.3 95L734.2 94.3M737.9 92.8L739.7 92.1M743.4 90.6L745.2 89.9M748.9 88.4L750.8 87.7M754.5 86.2L756.3 85.5M760 84L761.8 83.2M765.5 81.8L767.3 81";

// The dark line of the phone chart (used to read values on hover)
const MOBILE_DARK_D =
  "M81 351 L130 335 C145 332 152 336 160 351 L178 383 C186 397 200 398 214 391 C232 382 240 383 280 377 C295 374 305 370 316 363 L348 338 C358 330 368 329 380 331 L435 335";

type ChartHoverProps = {
  className: string;
  viewBox: [number, number, number, number]; // same as the chart underneath
  linePath: string; // the dark line
  top: number; // where the vertical line starts
  bottom: number; // where it ends
  y90k: number; // height of the 90K label
  step10k: number; // distance between two labels
  fontSize: number;
};

// Vertical line, circle and value that follow the pointer over a chart
const ChartHover = ({
  className,
  viewBox,
  linePath,
  top,
  bottom,
  y90k,
  step10k,
  fontSize,
}: ChartHoverProps) => {
  const pathRef = useRef<SVGPathElement>(null);
  const [point, setPoint] = useState<{
    x: number;
    y: number;
    value: number;
  } | null>(null);
  const [minX, minY, width, height] = viewBox;

  const handleMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const path = pathRef.current;
    if (!path) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const length = path.getTotalLength();
    const startX = path.getPointAtLength(0).x;
    const endX = path.getPointAtLength(length).x;

    const pointerX = minX + ((e.clientX - rect.left) / rect.width) * width;
    const pointerY = minY + ((e.clientY - rect.top) / rect.height) * height;
    const x = Math.min(Math.max(pointerX, startX), endX);

    // Find the point of the dark line directly above or below the pointer
    let low = 0;
    let high = length;
    for (let i = 0; i < 20; i++) {
      const middle = (low + high) / 2;
      if (path.getPointAtLength(middle).x < x) low = middle;
      else high = middle;
    }
    const lineY = path.getPointAtLength(low).y;

    setPoint({
      x,
      y: Math.min(Math.max(pointerY, top + 45), bottom - 25),
      value: Math.round(90000 - ((lineY - y90k) / step10k) * 10000),
    });
  };

  const flip = point !== null && point.x > minX + width - 100;

  return (
    <svg
      viewBox={viewBox.join(" ")}
      className={`absolute inset-0 h-full w-full cursor-crosshair touch-pan-y ${className}`}
      onPointerMove={handleMove}
      onPointerDown={handleMove}
      onPointerLeave={() => setPoint(null)}
      aria-hidden="true"
    >
      <path ref={pathRef} d={linePath} fill="none" stroke="none" />

      {point && (
        <g pointerEvents="none">
          <path
            d={`M${point.x} ${top}V${point.y - 15}M${point.x} ${point.y + 15}V${bottom}`}
            stroke="#52647A"
            strokeWidth="1"
          />
          <circle
            cx={point.x}
            cy={point.y}
            r="6"
            fill="#BAE0FF"
            stroke="#0050B3"
            strokeWidth="2"
          />
          <text
            x={point.x + (flip ? -22 : 22)}
            y={top + 24}
            textAnchor={flip ? "end" : "start"}
            fontSize={fontSize}
            fontWeight="500"
            fill="#121212"
          >
            {point.value.toLocaleString("en-US")}
          </text>
        </g>
      )}
    </svg>
  );
};

// How many testimonials are visible at once: 1 (mobile), 2 (md), 3 (lg), 4 (xl)
const getVisibleCount = () => {
  if (typeof window === "undefined") return 1;
  if (window.innerWidth >= 1280) return 4;
  if (window.innerWidth >= 1024) return 3;
  if (window.innerWidth >= 768) return 2;
  return 1;
};

const Home = () => {
  const [active, setActive] = useState(0);
  const total = testimonials.length;
  const navigate = useNavigate();

  // Loading screen shown after "Get Started for Free" is clicked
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

  const [visible, setVisible] = useState(getVisibleCount);

  useEffect(() => {
    const onResize = () => setVisible(getVisibleCount());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Never slide past the last testimonial so there is no empty space on wide screens
  const shift = Math.min(active, Math.max(total - visible, 0));

  const previous = () => setActive((i) => (i - 1 + total) % total);
  const next = () => setActive((i) => (i + 1) % total);

  const [openIndex, setOpenIndex] = useRefreshState<number | null>(
    "landing-openIndex",
    0,
  ); // first item open by default

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  // GSAP: scroll-triggered 3D animations (skipped for people who prefer reduced motion)
  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // Hero intro
      gsap.from("[data-hero]", {
        y: 40,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.12,
      });

      // Chart card tilts up out of a 3D angle as you scroll
      gsap.fromTo(
        "[data-tilt-card]",
        {
          rotationX: 30,
          y: 50,
          transformPerspective: 1200,
          transformOrigin: "50% 100%",
        },
        {
          rotationX: 0,
          y: 0,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-tilt-card]",
            start: "top 95%",
            end: "top 55%",
            scrub: true,
          },
        },
      );

      // NEW: the chart lines draw from left to right as you scroll. A clip
      // rectangle inside each chart grows from 0 to its full width.
      gsap.utils
        .toArray<SVGRectElement>("[data-chart-reveal]")
        .forEach((rect) => {
          const fullWidth = Number(rect.dataset.chartReveal) || 800;

          gsap.fromTo(
            rect,
            { attr: { width: 0 } },
            {
              attr: { width: fullWidth },
              ease: "none",
              scrollTrigger: {
                trigger: "[data-tilt-card]",
                start: "top 75%",
                end: "top 30%",
                scrub: 0.6,
              },
            },
          );
        });

      // Floating stat cards drift at different speeds (parallax depth)
      gsap.to("[data-float-a]", {
        y: 40,
        ease: "none",
        scrollTrigger: {
          trigger: "[data-tilt-card]",
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
        },
      });
      gsap.to("[data-float-b]", {
        y: -40,
        ease: "none",
        scrollTrigger: {
          trigger: "[data-tilt-card]",
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
        },
      });

      // NEW: section headings. The title and the line under it rise in one
      // after another when their section is scrolled to.
      ["[data-works-head]", "[data-why-head]", "[data-faq-head]"].forEach(
        (selector) => {
          gsap.from(`${selector} > *`, {
            y: 30,
            opacity: 0,
            duration: 0.8,
            ease: "power3.out",
            stagger: 0.12,
            scrollTrigger: { trigger: selector, start: "top 85%" },
          });
        },
      );

      // How it works: text slides in, devices swing in from the side
      gsap.from("[data-step]", {
        x: -40,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: { trigger: "[data-step]", start: "top 85%" },
      });
      gsap.fromTo(
        "[data-laptop]",
        {
          rotationY: -35,
          rotationX: 10,
          y: 60,
          opacity: 0,
          transformPerspective: 1000,
        },
        {
          rotationY: 0,
          rotationX: 0,
          y: 0,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-laptop]",
            start: "top 95%",
            end: "top 45%",
            scrub: true,
          },
        },
      );

      // Features: tablet swings in, cards flip up one after another
      gsap.fromTo(
        "[data-laptop2]",
        { rotationY: 25, y: 50, opacity: 0, transformPerspective: 1000 },
        {
          rotationY: 0,
          y: 0,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-laptop2]",
            start: "top 95%",
            end: "top 50%",
            scrub: true,
          },
        },
      );
      gsap.from("[data-feature]", {
        y: 60,
        opacity: 0,
        rotationX: -30,
        transformPerspective: 900,
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.15,
        scrollTrigger: { trigger: "[data-feature-grid]", start: "top 85%" },
      });

      // Testimonials heading
      gsap.from("[data-reveal]", {
        y: 30,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: { trigger: "[data-reveal]", start: "top 85%" },
      });

      // NEW: the testimonial slider rises in, then its arrows and dots follow
      gsap.from("[data-slider]", {
        y: 50,
        opacity: 0,
        scale: 0.96,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: { trigger: "[data-slider]", start: "top 88%" },
      });
      gsap.from("[data-slider-controls]", {
        y: 20,
        opacity: 0,
        duration: 0.7,
        ease: "power2.out",
        scrollTrigger: { trigger: "[data-slider-controls]", start: "top 95%" },
      });

      // FAQ: illustration floats, questions stagger in
      gsap.to("[data-float-img]", {
        y: -40,
        ease: "none",
        scrollTrigger: {
          trigger: "[data-float-img]",
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
        },
      });
      gsap.from("[data-faq-item]", {
        y: 30,
        opacity: 0,
        duration: 0.6,
        ease: "power2.out",
        stagger: 0.08,
        scrollTrigger: { trigger: "[data-faq]", start: "top 85%" },
      });

      // CTA
      gsap.from("[data-cta]", {
        y: 40,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: { trigger: "[data-cta]", start: "top 85%" },
      });
      // NEW: the two CTA buttons pop in one after another
      gsap.from("[data-cta-btns] > button", {
        y: 24,
        opacity: 0,
        duration: 0.7,
        ease: "back.out(1.6)",
        stagger: 0.12,
        scrollTrigger: { trigger: "[data-cta-btns]", start: "top 92%" },
      });
      gsap.fromTo(
        "[data-laptop3]",
        { rotationX: 30, y: 50, transformPerspective: 1200 },
        {
          rotationX: 0,
          y: 0,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-laptop3]",
            start: "top 95%",
            end: "top 50%",
            scrub: true,
          },
        },
      );
    });

    // Mouse tilt on the feature cards (only for devices with a real pointer)
    mm.add(
      "(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)",
      () => {
        const cards = gsap.utils.toArray<HTMLElement>("[data-feature]");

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

    // Images and fonts change the page height as they load, so recalculate the
    // trigger positions. This also covers arriving here from another page
    // through the navbar, where the browser's "load" event never fires again.
    let timer = 0;
    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    };

    const images = Array.from(document.images);
    images.forEach((img) => {
      if (!img.complete) img.addEventListener("load", refresh, { once: true });
    });
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);
    refresh();

    return () => {
      window.clearTimeout(timer);
      images.forEach((img) => img.removeEventListener("load", refresh));
      window.removeEventListener("load", refresh);
      mm.revert();
    };
  }, []);

  // Opening or closing an FAQ changes the page height
  useEffect(() => {
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 50);
    return () => window.clearTimeout(id);
  }, [openIndex]);

  const features = [
    {
      title: "Real-Time Visibility",
      description:
        "See performance, trends, and changes as they happen—no delays.",
      icon: vol,
    },
    {
      title: "Actionable Insights",
      description:
        "Automatically surface key insights so teams focus on what matters.",
      icon: bulb,
    },
    {
      title: "Proactive Monitoring",
      description: "Get notified before issues impact users or operations.",
      icon: bell,
    },
    {
      title: "Secure & Scalable",
      description: "Enterprise-grade security built to scale with your data.",
      icon: shield,
    },
  ];

  return (
    <>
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

      <section className="relative isolate overflow-hidden px-4 pt-6 pb-6 md:pt-10 xl:pt-25">
        {/* Dotted background */}
        <img
          src={dot}
          alt=""
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover object-top"
        />

        <div className="flex flex-col items-center text-center">
          <h1
            data-hero
            className="geist max-w-[343px] text-[min(64px,17vw)] font-normal leading-[0.9375] tracking-tight text-[#121212] md:max-w-[960px]"
          >
            Turn Data into Action instantly
            <span className="font-semibold">.</span>
          </h1>

          <p
            data-hero
            className="mt-4 w-full max-w-85.75 bg-white py-1 text-[14px] font-normal leading-4.5 text-[#73818C] geist md:max-w-[800px]"
          >
            Empower your workflow with real-time analytics, smart
            visualizations, and effortless data management designed for results.
          </p>

          {/* Layout only: places your buttons side by side */}
          <div
            data-hero
            className="mt-3 -mb-2 flex flex-wrap items-center justify-center gap-5 bg-white p-2 geist"
          >
            <button
              type="button"
              onClick={() => {
                navigate("/contact");
                window.scrollTo(0, 0); // open the Contact Us page from the top
              }}
              className="cursor-pointer rounded-lg border border-[#E7F0F8] bg-white px-3 py-1.25 text-[14px] font-normal text-[#1A1A1A] transition-colors duration-200 hover:border-[#1890FF] hover:text-[#1890FF] focus-visible:border-[#1890FF] focus-visible:text-[#1890FF] focus-visible:outline-none"
            >
              Book a Demo
            </button>
            <button
              type="button"
              onClick={handleGetStarted}
              disabled={isLoading}
              className="cursor-pointer rounded-lg border border-[#0050B3] bg-[#1890FF] px-3 py-1.25 text-[14px] font-normal text-white transition-colors duration-200 hover:bg-[#096DD9] focus-visible:bg-[#096DD9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1890FF] disabled:cursor-not-allowed"
            >
              Get Started for Free
            </button>
          </div>
        </div>
      </section>
      <section className="geist p-4.5 pb-22 md:px-8 md:pt-0">
        <div className="relative mx-auto h-[483px] w-full max-w-[344px] md:h-[480px] md:max-w-[1200px]">
          {/* Chart card */}
          <div
            data-tilt-card
            className="absolute left-0 top-[77px] aspect-[422/432] w-full overflow-hidden rounded-2xl border border-[#E7F0F8] bg-white shadow-[0_4px_16px_#040C4214] md:left-1/2 md:top-[76px] md:aspect-[800/350] md:max-w-[800px] md:-translate-x-1/2"
          >
            {/* Mobile chart */}
            <svg
              viewBox="13 109 422 432"
              className="h-full w-full md:hidden"
              role="img"
              aria-label="Performance trends chart"
            >
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#121212" stopOpacity="0.04" />
                  <stop offset="100%" stopColor="#121212" stopOpacity="0" />
                </linearGradient>

                {/* The lines are only shown inside this box. GSAP grows its
                    width from 0 as you scroll, which draws the lines. */}
                <clipPath id="trendReveal">
                  <rect
                    data-chart-reveal="422"
                    x="13"
                    y="109"
                    width="422"
                    height="432"
                  />
                </clipPath>
              </defs>

              <text
                x="33"
                y="147"
                fontSize="16"
                fontWeight="500"
                fill="#121212"
              >
                Performance Trends
              </text>

              <g fontSize="15" fill="#73818C">
                <text x="33" y="218">
                  90K
                </text>
                <text x="33" y="293">
                  80K
                </text>
                <text x="33" y="368">
                  70K
                </text>
                <text x="33" y="442">
                  60k
                </text>
                <text x="263" y="490">
                  Tues
                </text>
                <text x="398" y="490">
                  Wed
                </text>
              </g>

              <g clipPath="url(#trendReveal)">
                {/* Soft fill under the dark line */}
                <path
                  d="M81 351 L130 335 C145 332 152 336 160 351 L178 383 C186 397 200 398 214 391 C232 382 240 383 280 377 C295 374 305 370 316 363 L348 338 C358 330 368 329 380 331 L435 335 L435 470 L81 470 Z"
                  fill="url(#trendFill)"
                />

                {/* Dashed blue line */}
                <path
                  d="M81 402 L142 342 Q148 337 156 338 L232 341 L295 345 Q302 345 308 340 L400 284 Q408 279 415 285 L436 320"
                  fill="none"
                  stroke="#A9C1E0"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                />

                {/* Solid dark line */}
                <path
                  d="M81 351 L130 335 C145 332 152 336 160 351 L178 383 C186 397 200 398 214 391 C232 382 240 383 280 377 C295 374 305 370 316 363 L348 338 C358 330 368 329 380 331 L435 335"
                  fill="none"
                  stroke="#121212"
                  strokeWidth="1.3"
                />
              </g>
            </svg>

            {/* Tablet + desktop chart */}
            <svg
              viewBox="0 0 800 350"
              className="hidden h-full w-full md:block"
              role="img"
              aria-label="Performance trends chart"
            >
              <defs>
                {/* Soft shadow under the dark line, strongest in the middle */}
                <radialGradient
                  id="trendFillWide"
                  cx="0"
                  cy="0"
                  r="1"
                  gradientUnits="userSpaceOnUse"
                  gradientTransform="translate(413.4 119.2) rotate(90) scale(149.054 358.499)"
                >
                  <stop stopOpacity="0.1" />
                  <stop offset="1" stopOpacity="0" />
                </radialGradient>

                {/* Same idea as above, for the wide chart */}
                <clipPath id="trendRevealWide">
                  <rect
                    data-chart-reveal="800"
                    x="0"
                    y="0"
                    width="800"
                    height="350"
                  />
                </clipPath>
              </defs>

              <text x="16" y="31" fontSize="14" fontWeight="500" fill="#121212">
                Performance Trends
              </text>

              <g fontSize="13" fill="#73818C">
                <text x="16" y="87">
                  90K
                </text>
                <text x="16" y="148">
                  80K
                </text>
                <text x="16" y="209">
                  70K
                </text>
                <text x="16" y="269">
                  60k
                </text>
                <text x="91" y="309">
                  Mon
                </text>
                <text x="197" y="309">
                  Tues
                </text>
                <text x="311" y="309">
                  Wed
                </text>
                <text x="410" y="309">
                  Thurs
                </text>
                <text x="531" y="309">
                  Fri
                </text>
                <text x="638" y="309">
                  Sat
                </text>
                <text x="745" y="309">
                  Sun
                </text>
              </g>

              <g clipPath="url(#trendRevealWide)">
                {/* Soft fill under the dark line */}
                <path d={FILL_D} fill="url(#trendFillWide)" />

                {/* Dashed blue line (the dashes are part of the path) */}
                <path
                  d={DASH_D}
                  fill="none"
                  stroke="#A0BCE8"
                  strokeLinecap="round"
                />

                {/* Solid dark line */}
                <path
                  d={DARK_D}
                  fill="none"
                  stroke="#121212"
                  strokeLinecap="round"
                />
              </g>
            </svg>

            {/* Hover guide: phone chart */}
            <ChartHover
              className="md:hidden"
              viewBox={[13, 109, 422, 432]}
              linePath={MOBILE_DARK_D}
              top={175}
              bottom={470}
              y90k={213}
              step10k={74.7}
              fontSize={17}
            />

            {/* Hover guide: tablet + desktop chart */}
            <ChartHover
              className="hidden md:block"
              viewBox={[0, 0, 800, 350]}
              linePath={DARK_D}
              top={55}
              bottom={297}
              y90k={82.5}
              step10k={61}
              fontSize={14}
            />
          </div>

          {/* Active Users card */}
          <div
            data-float-a
            className="absolute right-[3px] top-0 z-10 h-26 w-[217.6px] rounded-2xl border border-[#E7F0F8] bg-white p-3 shadow-[0_4px_16px_#040C4214] md:right-12 xl:right-0"
          >
            <div className="flex h-6 items-start justify-between">
              <h5 className="text-[14px] font-normal text-[#52647A]">
                Active Users
              </h5>
              <img src={profile} alt="" className="size-6" />
            </div>
            <p className="text-[20px] font-medium text-[#121212]">6563</p>
            <div className="mt-1 flex items-center gap-1">
              <p className="text-[12px] text-[#73818C]">up 0% this month</p>
              <img src={c2} alt="" />
            </div>
          </div>

          {/* Total Revenue card */}
          <div
            data-float-b
            className="absolute bottom-0 left-0 z-10 h-26 w-[217.6px] rounded-2xl border border-[#E7F0F8] bg-white p-3 shadow-[0_4px_16px_#040C4214] md:left-2 xl:left-0"
          >
            <div className="flex h-6 items-start justify-between">
              <h5 className="text-[14px] font-normal text-[#52647A]">
                Total Revenue
              </h5>
              <img src={dollar} alt="" className="size-6" />
            </div>
            <p className="text-[20px] font-medium text-[#121212]">$124k</p>
            <div className="mt-1 flex items-center gap-1">
              <p className="text-[12px] text-[#73818C]">up 0% this month</p>
              <img src={c2} alt="" />
            </div>
          </div>
        </div>
      </section>

      {/* One continuous background: white → blue → black → blue → white */}
      <section className="geist relative z-10 -mt-0.5 w-full overflow-hidden bg-[linear-gradient(180deg,#ffffff_14px,#a9bfe6_49px,#3d9bfa_76px,#1890ff_92px,#0b4f91_123px,#121212_162px,#121212_calc(100%-131px),#0b4f91_calc(100%-109px),#1890ff_calc(100%-90px),#3d9bfa_calc(100%-76px),#a9bfe6_calc(100%-54px),#ffffff_calc(100%-22px))]">
        <div className="mx-auto max-w-[1200px] px-8.5 pt-48 pb-43 md:px-8 md:pb-65">
          <div
            data-works-head
            className="flex flex-col items-center text-center"
          >
            <h1 className="max-w-70 text-[32px] font-medium leading-10 text-white md:max-w-none">
              How InsightsHub Works
            </h1>

            <p className="mt-4 text-[13px] font-normal leading-5 text-[#73818C] md:text-[14px]">
              From raw data to actionable insights in minutes
            </p>
          </div>

          <div className="md:mt-26 md:flex md:items-center md:justify-between md:gap-10">
            <div
              data-step
              className="mt-6 md:mt-0 md:max-w-[403px] xl:max-w-[666px]"
            >
              <p className="text-[40px] font-semibold leading-12 text-white">
                01
              </p>

              <h2 className="mt-2 text-[20px] font-medium leading-7 text-white">
                Connect Your Data
              </h2>

              <p className="mt-3 text-[14px] font-normal leading-5.5 text-[#73818C]">
                Easily connect your databases, APIs, and cloud tools, or upload
                your data in seconds—no complex setup required. InsightHub
                securely supports CSV files, APIs, cloud applications, and
                real-time data streams.
              </p>
            </div>

            <img
              src={laptop}
              alt="Devices connected to the cloud"
              data-laptop
              className="mx-auto mt-16 block w-full max-w-61 md:mx-0 md:mt-0 md:max-w-85 md:shrink-0 xl:mr-8"
            />
          </div>
        </div>
      </section>

      <section className="px-4 mt-12 flex flex-col md:px-8">
        <div
          data-why-head
          className="flex flex-col items-center justify-center text-center gap-1.25"
        >
          <h1 className="font-medium text-[32px] text-[#121212]">
            Why Teams Choose InsightHub
          </h1>
          <p className="font-normal text-[14px] text-[#73818C]">
            Everything you need to monitor performance, detect issues, and act
            with confidence.
          </p>
        </div>

        <div className="md:mx-auto md:mt-15 md:w-full md:max-w-[1200px] lg:flex lg:items-center lg:justify-between lg:gap-9">
          <div className="lg:flex lg:min-w-0 lg:flex-1 lg:justify-center">
            <img
              src={laptop2}
              data-laptop2
              alt=""
              className="mx-auto mt-18 max-w-full md:w-full md:max-w-[360px] lg:mt-0 xl:max-w-[570px]"
            />
          </div>

          <div
            data-feature-grid
            className="-mx-2 mt-16 flex flex-col gap-6 md:mx-auto md:grid md:max-w-[532px] md:grid-cols-2 md:items-center lg:mx-0 lg:mt-0 lg:w-[532px] lg:shrink-0"
          >
            {features.map((feature) => (
              <div
                key={feature.title}
                data-feature
                className="mx-auto min-h-27 w-full max-w-90 rounded-2xl border border-[#E7F0F8] bg-white p-4 shadow-[0_4px_4px_0_#040C4214] md:mx-0 md:max-w-none"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-medium text-[14px] leading-5 text-[#121212]">
                    {feature.title}
                  </h2>
                  <img src={feature.icon} alt="" className="size-6 shrink-0" />
                </div>

                <p className="mt-3 font-normal text-[14px] leading-5.5 text-[#73818C]">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="geist px-2 mt-16 md:px-0">
        <div className="relative isolate mx-auto w-full max-w-90 overflow-hidden bg-black pt-11 pb-10 text-white md:max-w-none md:pt-15 md:pb-16">
          {/* Background pattern */}
          <img
            src={box}
            alt=""
            className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover"
          />

          <div className="flex flex-col items-center text-center">
            <h2
              data-reveal
              className="w-58.5 text-[32px] font-medium leading-10 md:w-auto"
            >
              Why Teams Choose InsightHub
            </h2>
            <p
              data-reveal
              className="mt-1.5 w-58.5 text-[14px] font-normal leading-5.5 text-[#73818C] md:w-auto"
            >
              Everything you need to monitor performance, detect issues, and act
              with confidence.
            </p>
          </div>

          {/* Sliding testimonials */}
          <div
            data-slider
            className="mt-8 overflow-hidden md:mx-auto md:w-[624px] md:max-w-full lg:w-[936px] xl:w-[1248px]"
            aria-live="polite"
          >
            <div
              className="flex transition-transform duration-500 ease-in-out translate-x-[calc(var(--shift)*-100%)] md:translate-x-[calc(var(--shift)*-312px)]"
              style={{ "--shift": shift } as CSSProperties}
            >
              {testimonials.map((item, index) => (
                <figure
                  key={index}
                  aria-hidden={index < shift || index >= shift + visible}
                  className="m-0 flex w-full shrink-0 flex-col px-5.5 md:w-[312px] md:pl-[39px] md:pr-1"
                >
                  <blockquote className="text-[14px] font-medium leading-5.5">
                    {item.quote}
                  </blockquote>

                  <figcaption className="mt-auto flex items-center gap-4 pt-4">
                    {item.photo ? (
                      <img
                        src={item.photo}
                        alt={item.name}
                        className="h-[49.6px] w-10 shrink-0 rounded-md object-cover"
                      />
                    ) : (
                      <div className="h-[49.6px] w-10 shrink-0 rounded-md bg-[#333]" />
                    )}

                    <div>
                      <p className="text-[16px] font-medium leading-5">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-[12px] font-normal leading-4">
                        {item.role}
                      </p>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          {/* Arrows and dots */}
          <div
            data-slider-controls
            className="mt-10 flex items-center justify-center gap-6"
          >
            <button
              type="button"
              onClick={previous}
              aria-label="Previous testimonial"
              className="flex size-9 cursor-pointer items-center justify-center rounded-xl bg-white text-[#121212]"
            >
              <svg
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>

            <div className="flex items-center gap-1.5">
              {testimonials.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setActive(index)}
                  aria-label={`Show testimonial ${index + 1}`}
                  className={`h-[3px] cursor-pointer rounded-full transition-all duration-300 ${
                    index === active ? "w-4 bg-[#1890FF]" : "w-[3px] bg-white"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={next}
              aria-label="Next testimonial"
              className="flex size-9 cursor-pointer items-center justify-center rounded-xl bg-white text-[#121212]"
            >
              <svg
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* Question illustration on the left, heading + FAQ on the right (tablet/desktop) */}
      <div className="md:mx-auto md:mt-16 md:max-w-[1200px] md:px-8 lg:flex lg:items-center lg:justify-between lg:gap-10">
        <img
          src={question}
          data-float-img
          alt=""
          className="mx-auto mt-12 md:mt-0 md:w-[434px] md:max-w-full lg:mx-0 lg:max-w-[45%] lg:shrink-0"
        />

        <div className="md:mx-auto md:mt-12 md:w-[600px] md:max-w-full lg:mx-0 lg:mt-0 lg:w-[474px] xl:w-[651px]">
          <section className="px-4 mt-28 md:mt-0 md:px-0">
            <div
              data-faq-head
              className="flex flex-col items-center justify-center text-center gap-1.25"
            >
              <h1 className="font-medium text-[32px] text-[#121212] w-85.75 md:w-full">
                Got questions? We’ve got answers.
              </h1>
              <p className="font-normal text-[14px] text-[#73818C] w-85.75 md:w-full">
                We’ve answered the questions customers ask us most, so you can
                get started with confidence and clarity.
              </p>
            </div>
          </section>

          <section className="px-4 mt-12 md:px-0">
            <div data-faq className="flex flex-col gap-3">
              {faqs.map((faq, index) => {
                const isOpen = openIndex === index;

                return (
                  <div
                    key={faq.question}
                    data-faq-item
                    className="w-full max-w-85.75 mx-auto rounded-[12px] py-3 px-4 bg-[#FFFFFF] shadow-[0_4px_4px_0_#040C4214] md:max-w-none"
                  >
                    <button
                      type="button"
                      onClick={() => toggle(index)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <h2 className="font-medium text-[14px] text-[#121212]">
                        {faq.question}
                      </h2>

                      {isOpen ? (
                        <GoX className="shrink-0" />
                      ) : (
                        <GoPlus className="shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <p className="font-normal text-[#73818C] text-[14px] mt-6">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      <section className="px-4 mt-12 md:mt-26 md:mb-32 lg:mx-auto lg:flex lg:max-w-[960px] lg:items-center lg:justify-between lg:gap-10 lg:px-8 xl:max-w-[1040px] xl:px-0">
        <div>
          <div
            data-cta
            className="flex flex-col items-center justify-center lg:items-start"
          >
            <h1 className="font-medium text-[32px] text-[#121212] w-85.75 lg:w-auto lg:whitespace-nowrap">
              Try InsightHub risk-free
            </h1>

            <p className="font-normal text-[14px] text-[#73818C] w-85.75 lg:w-[350px] xl:w-[400px]">
              Get full access to powerful insights, performance tracking, and
              dashboards—no commitment during your trial period.
            </p>
          </div>

          <div
            data-cta-btns
            className="mt-3 -mb-2 flex items-center justify-center gap-5 bg-white p-2 -ml-12 lg:mt-7 lg:mb-0 lg:ml-0 lg:justify-start lg:p-0"
          >
            <button
              type="button"
              onClick={() => {
                navigate("/contact");
                window.scrollTo(0, 0); // open the Contact Us page from the top
              }}
              className="cursor-pointer rounded-lg border border-[#E7F0F8] bg-white px-3 py-1.25 text-[14px] font-normal text-[#1A1A1A] transition-colors duration-200 hover:border-[#1890FF] hover:text-[#1890FF] focus-visible:border-[#1890FF] focus-visible:text-[#1890FF] focus-visible:outline-none"
            >
              Book a Demo
            </button>
            <button
              type="button"
              onClick={handleGetStarted}
              disabled={isLoading}
              className="cursor-pointer rounded-lg border border-[#0050B3] bg-[#1890FF] px-3 py-1.25 text-[14px] font-normal text-white transition-colors duration-200 hover:bg-[#096DD9] focus-visible:bg-[#096DD9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1890FF] disabled:cursor-not-allowed"
            >
              Get Started for Free
            </button>
          </div>
        </div>

        <img
          src={laptop3}
          data-laptop3
          alt=""
          className="mt-20 mx-auto max-w-full lg:mx-0 lg:mt-0 lg:w-[445px] lg:max-w-[50%] lg:shrink-0"
        />
      </section>
    </>
  );
};

export default Home;
