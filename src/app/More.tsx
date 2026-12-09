import { CiSettings } from "react-icons/ci";
import { RiArrowDownSLine } from "react-icons/ri";
import speed from "../assets/dashboard-speed-01.svg";
import MJ from "../assets/MJ.svg";
import ThemeToggle from "../layout/ThemeToggle";

type MoreProps = {
  // Called with a page path when Performance or Settings is tapped
  onNavigate?: (path: string) => void;
};

// The card that slides up from the footer's More button
const More = ({ onNavigate }: MoreProps) => {
  return (
    <div
      className="flex min-h-61.5 w-full flex-col gap-5 rounded-[20px] bg-white px-8
     py-6 shadow-[0_0_40px_5px_#EBF2F980]"
    >
      <button
        type="button"
        onClick={() => onNavigate?.("/performance")}
        className="flex cursor-pointer items-center gap-2.5 text-left"
      >
        <img src={speed} alt="" className="text-[#73818C]" />

        <span className="text-[14px] font-normal text-[#73818C]">
          Performance
        </span>
      </button>

      {/* Opens the Settings page */}
      <button
        type="button"
        onClick={() => onNavigate?.("/settings")}
        className="flex cursor-pointer items-center gap-2.5 text-left"
      >
        <CiSettings aria-hidden="true" className="text-[#73818C]" />

        <span className="text-[14px] font-normal text-[#73818C]">Settings</span>
      </button>

      <div className="w-full border border-[#E7F0F8]"></div>

      {/* User row: the email shortens with "..." instead of pushing the icons out */}
      <div className="mt-4 flex w-full items-center gap-4">
        <img src={MJ} alt="" className="h-9 w-9 shrink-0" />

        <div className="flex min-w-0 flex-1 flex-col">
          <h4 className="truncate text-[14px] font-normal text-[#121212]">
            Maria Johnson
          </h4>

          <p className="truncate text-[12px] font-normal text-[#73818C]">
            Mariajohnson32@gmail.com
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-4">
          <RiArrowDownSLine aria-hidden="true" className="text-[#121212]" />

          {/* Light / dark mode: the same toggle as in the sidebar */}
          <ThemeToggle />
        </div>
      </div>
    </div>
  );
};

export default More;
