import logo from "../assets/logo.svg";
import top from "../assets/top.svg";
import x from "../assets/x.svg";
import fb from "../assets/fb.svg";
import ig from "../assets/ig.svg";
import linkedin from "../assets/in.svg";
import send from "../assets/send.svg";

// Scrolls the page back to the top. It jumps instantly instead of gliding for
// people who have "reduce motion" turned on in their device settings.
const scrollToTop = () => {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
};

const Footer = () => {
  return (
    // md:hidden: shown on phones only, hidden from tablet (768px) up
    <div className="p-4.5 md:hidden">
      <div className="mx-auto max-w-[1200px]">
        <div className="md:flex md:gap-9 xl:gap-12">
          {/* Brand column */}
          <div className="md:flex md:w-[240px] md:shrink-0 md:flex-col lg:w-[290px]">
            <div className="flex gap-2">
              <img src={logo} alt="" className="w-[20.15px] h-5 mt-1" />

              <h4 className="font-semibold text-[#1890FF] text-[16px] ">
                InsightsHub
              </h4>
            </div>

            <p className="font-normal text-[#73818C] text-[14px] mt-6">
              Built for reliability and security, InsightHub delivers real-time
              analytics and performance insights trusted by growing teams
              worldwide.
            </p>

            {/* The image and the text are one button: tapping either scrolls
                to the top. w-fit keeps the tap area to just these two. */}
            <button
              type="button"
              onClick={scrollToTop}
              className="mt-8 flex w-fit cursor-pointer items-center gap-2.5 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-[#1890FF] md:mt-auto md:pt-8"
            >
              <img src={top} alt="" className="w-8 h-[31.01px]" />

              <span className="font-medium text-[14px] text-[#121212]">
                Back to top
              </span>
            </button>
          </div>

          {/* Links + newsletter column */}
          <div className="md:flex md:min-w-0 md:flex-1 md:flex-col">
            {/* Links grid: two stacked rows on mobile, one row on tablet/desktop */}
            <div className="md:mt-8 md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-8 lg:grid-cols-4 xl:grid-cols-5">
              <div className="grid grid-cols-2 gap-x-6 mt-12 md:contents">
                <div className="flex flex-col gap-2.5">
                  <h2 className="font-medium text-[#121212] text-[16px]">
                    Product
                  </h2>

                  <p className="font-normal text-[#73818C] text-[14px]">
                    Security
                  </p>
                  <p className="font-normal text-[#73818C] text-[14px]">
                    Automation
                  </p>
                  <p className="font-normal text-[#73818C] text-[14px]">
                    Remote Control
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  <h2 className="font-medium text-[#121212] text-[16px]">
                    Company
                  </h2>

                  <p className="font-normal text-[#73818C] text-[14px]">
                    About Us
                  </p>
                  <p className="font-normal text-[#73818C] text-[14px]">
                    Careers
                  </p>
                  <p className="font-normal text-[#73818C] text-[14px]">
                    Become a Partner
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-6 mt-8 md:contents">
                <div className="flex flex-col gap-2.5">
                  <h2 className="font-medium text-[#121212] text-[16px]">
                    Resources
                  </h2>

                  <p className="font-normal text-[#73818C] text-[14px]">
                    Contact Support
                  </p>
                  <p className="font-normal text-[#73818C] text-[14px]">
                    What's New
                  </p>
                  <p className="font-normal text-[#73818C] text-[14px]">
                    Customer Stories
                  </p>
                </div>

                {/* Legal is not shown in the tablet design, so it is hidden between md and xl */}
                <div className="flex flex-col gap-2.5 md:hidden xl:flex">
                  <h2 className="font-medium text-[#121212] text-[16px]">
                    Legal
                  </h2>

                  <p className="font-normal text-[#73818C] text-[14px]">
                    Privacy
                  </p>
                  <p className="font-normal text-[#73818C] text-[14px]">
                    Terms
                  </p>
                  <p className="font-normal text-[#73818C] text-[14px]">
                    Cancellation
                  </p>
                </div>
              </div>

              <div className="md:mt-7 xl:mt-14">
                <h5 className="font-medium text-[#121212] text-[16px] mt-6 md:mt-0">
                  Socials
                </h5>

                <div className="flex gap-4 mt-6 md:mt-5">
                  <img src={x} alt="" />
                  <img src={fb} alt="" />
                  <img src={ig} alt="" />
                  <img src={linkedin} alt="" />
                </div>
              </div>
            </div>

            {/* Newsletter: stacked on mobile, label + input in one row on tablet/desktop */}
            <div className="md:order-first lg:flex lg:items-center lg:gap-6">
              <h5 className="font-medium text-[#121212] text-[14px] mt-6 md:mt-0 lg:shrink-0 lg:whitespace-nowrap">
                Subscribe To Our Newsletter
              </h5>

              <div className="relative flex w-full max-w-85.75 mt-8 md:mt-4 md:max-w-none lg:mt-0 lg:flex-1">
                <input
                  type="text"
                  placeholder="Enter your Email"
                  className="w-full h-12 rounded-lg border 
      border-[#E7F0F8] py-2.75 px-4 gap-2.5 placeholder:text-[14px] font-medium text-[#C6CCD3]"
                />

                <img
                  src={send}
                  alt=""
                  className="absolute right-3 top-2 md:right-4"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="border border-[#E7F0F8] mt-6 md:mt-9"></div>

        {/* Bottom bar: three items in one row on tablet/desktop */}
        <div className="md:mt-6 md:flex md:items-center md:justify-between">
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 mt-6 md:contents">
            <p className="font-normal text-[14px] text-[#73818C]">
              © 2026 — Copyright
            </p>

            <p className="font-normal text-[14px] text-[#73818C]">
              Terms & Conditions
            </p>
          </div>

          <p className="font-normal text-[14px] text-[#73818C] mt-4 md:mt-0">
            Privacy
          </p>
        </div>
      </div>
    </div>
  );
};

export default Footer;
