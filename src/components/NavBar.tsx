import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import gsap from "gsap";
import logo from "../assets/logo.svg";

// Each link goes to a real page (a route in App.tsx), without reloading the site
const links = [
  { label: "Features", to: "/features" },
  { label: "Pricing", to: "/pricing" },
  { label: "Contact Us", to: "/contact" },
];

// The hamburger bars are 2px thick with a 2px gap, so the outer bars sit 4px
// from the middle one. Moving them 4px puts them on top of each other: the X.
const BAR_STEP = 4;

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();

  const headerRef = useRef<HTMLElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const reduceMotionRef = useRef(false);

  // Every new page opens at the top (unless the address points at a #section)
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  // Builds the open/close animation once. It plays forward to open the menu and
  // backward to close it, so both directions always match, even if the button
  // is tapped again halfway through.
  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    reduceMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(header);

      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: "power3.out" },
      });

      // 1. The hamburger turns into an X
      tl.to(
        q("[data-bar='top']"),
        { y: BAR_STEP, rotation: 45, duration: 0.35, ease: "power2.inOut" },
        0,
      )
        .to(
          q("[data-bar='mid']"),
          { scaleX: 0, autoAlpha: 0, duration: 0.2, ease: "power2.in" },
          0,
        )
        .to(
          q("[data-bar='bot']"),
          { y: -BAR_STEP, rotation: -45, duration: 0.35, ease: "power2.inOut" },
          0,
        )
        // 2. The menu drops down from under the bar
        .fromTo(
          q("[data-menu-panel]"),
          { yPercent: -100, autoAlpha: 0 },
          { yPercent: 0, autoAlpha: 1, duration: 0.55 },
          0,
        )
        // 3. The links, then the buttons, appear one after another
        .fromTo(
          q("[data-menu-item]"),
          { y: 16, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.07 },
          0.25,
        );

      tlRef.current = tl;
    }, header);

    return () => {
      ctx.revert();
      tlRef.current = null;
    };
  }, []);

  // Open: play forward. Close: play backward (a little faster).
  // People who prefer reduced motion get the change with no visible animation.
  useEffect(() => {
    const tl = tlRef.current;
    if (!tl) return;

    const instant = reduceMotionRef.current;
    if (open) tl.timeScale(instant ? 100 : 1).play();
    else tl.timeScale(instant ? 100 : 1.4).reverse();
  }, [open]);

  // Lock page scroll while the menu is open and close it with Escape
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Close the menu if the screen grows to the desktop layout
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <header ref={headerRef} className="geist relative z-40 w-full bg-white">
      {/* Bar: sits above the dropdown, so the hamburger stays visible and turns
          into an X. A thin line appears under it while the menu is open. */}
      <div
        className={`relative z-20 w-full bg-white transition-shadow duration-300 ${
          open ? "shadow-[inset_0_-1px_0_0_#E7F0F8]" : ""
        }`}
      >
        <div className="mx-auto flex h-14 max-w-300 items-center justify-between px-4 md:h-17 md:px-8 xl:px-0">
          <Link
            to="/"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2"
          >
            <img src={logo} alt="" className="h-5 w-[20.15px]" />
            <span className="text-[16px] font-semibold text-[#1890FF]">
              InsightsHub
            </span>
          </Link>

          {/* Desktop links */}
          <nav className="hidden items-center gap-9 xl:flex">
            {links.map((link) => (
              <NavLink
                key={link.label}
                to={link.to}
                className={({ isActive }) =>
                  `text-[14px] font-normal ${
                    isActive ? "text-[#1890FF]" : "text-[#73818C]"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Desktop buttons */}
          <div className="hidden items-center gap-5 xl:flex">
            <Link
              to="/login"
              className="cursor-pointer rounded-lg border border-[#E7F0F8] bg-white px-3 py-1.25 text-[14px] font-normal text-[#1A1A1A]"
            >
              Login
            </Link>
            <Link
              to="/signup"
              className="cursor-pointer rounded-lg border border-[#0050B3] bg-[#1890FF] px-3 py-1.25 text-[14px] font-normal text-white"
            >
              Get Started for Free
            </Link>
          </div>

          {/* Hamburger (mobile + tablet): one button that opens AND closes the
              menu. Its three bars are animated by GSAP into an X. */}
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            className="flex size-9 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-[#E7F0F8] bg-white text-[#121212] xl:hidden"
          >
            <span
              data-bar="top"
              aria-hidden="true"
              className="block h-0.5 w-4 rounded-full bg-current"
            />
            <span
              data-bar="mid"
              aria-hidden="true"
              className="block h-0.5 w-4 rounded-full bg-current"
            />
            <span
              data-bar="bot"
              aria-hidden="true"
              className="block h-0.5 w-4 rounded-full bg-current"
            />
          </button>
        </div>
      </div>

      {/* Full-screen menu (mobile + tablet): drops down from under the bar.
          "invisible" keeps it hidden until GSAP takes over, so it never flashes. */}
      <div
        id="mobile-menu"
        data-menu-panel
        aria-hidden={!open}
        className="invisible fixed inset-0 z-10 flex flex-col bg-white pt-14 md:pt-17 xl:hidden"
      >
        <nav className="flex min-h-0 flex-1 flex-col items-center gap-4.5 overflow-y-auto pt-10">
          {links.map((link) => (
            <NavLink
              key={link.label}
              to={link.to}
              data-menu-item
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `text-[14px] font-normal leading-6 ${
                  isActive ? "text-[#1890FF]" : "text-[#73818C]"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        {/* Buttons: space at the sides, between them and below them. The
            bottom padding also clears the iPhone home bar. */}
        <div className="flex shrink-0 flex-col gap-3 px-4 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:px-8">
          <Link
            to="/login"
            data-menu-item
            onClick={() => setOpen(false)}
            className="flex h-10 w-full cursor-pointer items-center justify-center rounded-lg border border-[#E7F0F8] bg-white text-[14px] font-medium text-[#1A1A1A]"
          >
            Login
          </Link>
          <Link
            to="/signup"
            data-menu-item
            onClick={() => setOpen(false)}
            className="flex h-10 w-full cursor-pointer items-center justify-center rounded-lg border border-[#0050B3] bg-[#1890FF] text-[14px] font-medium text-white"
          >
            Get Started for Free
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
