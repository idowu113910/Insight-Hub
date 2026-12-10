import clock from "../assets/time.svg";
import { RiDeleteBin6Line } from "react-icons/ri";
import check from "../assets/mark.svg";
import yellow from "../assets/yellow color.svg";

const Notification = () => {
  return (
    <>
      <div className="p-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-medium text-[20px] text-[#121212]">Alerts</h1>

          <p className="font-normal text-[12px] text-[#73818C]">
            Monitor performance metrics, trends, and insights in real time.
          </p>
        </div>

        <div className="flex gap-1.25 w-full mt-8">
          <button className="border w-10.25 h-8 text-white font-normal text-[14px] rounded-lg py-1.25 px-3 bg-[#1890FF]">
            All
          </button>
          <button className="font-normal text-[14px] text-[#73818C] w-32.25 h-8 rounded-lg border border-[#E7F0F8] py-1.25 px-2 bg-[#F8FAFC]">
            High priority ( 8 )
          </button>
          <button className="font-normal text-[14px] text-[#73818C] rounded-lg border border-[#E7F0F8] py-1.25 px-3 bg-[#F8FAFC]">
            Pending ( 4 )
          </button>
        </div>

        <div className="flex gap-4 mt-12">
          <img src={clock} alt="" />

          <div className="flex flex-col w-38.5">
            <h2 className="font-normal text-[14px] text-[#121212] w-33">
              Usage spike detected in region west
            </h2>

            <p className="font-normal text-[12px] text-[#73818C] w-33">
              There was a 30% increase in data processing volume compared to the
              previous hours.
            </p>
          </div>

          <div className="flex gap-4 items-center mt-2">
            <button
              className="bg-[#1890FF] w-14.5 h-8 rounded-lg border 
            border-[#E7F0F8] py-1.25 px-3 font-normal text-[14px] text-white"
            >
              Read
            </button>

            <RiDeleteBin6Line className="text-[#121212]" />
          </div>
        </div>

        <div className="border border-[#E7F0F8] w-78 ml-2 mt-6"></div>

        <div className="flex gap-4 mt-12 ">
          <img src={check} alt="" />

          <div className="flex flex-col w-38.5">
            <h2 className="font-normal text-[14px] text-[#73818C] w-33">
              Scheduled Maintenance
            </h2>

            <p className="font-normal text-[12px] text-[#73818C] w-33">
              A scheduled maintenance is complete and system is fully
              operational.
            </p>
          </div>

          <div className="flex gap-4 items-center mt-2">
            <button
              className="bg-[#1890FF] w-14.5 h-8 rounded-lg border 
            border-[#E7F0F8] py-1.25 px-3 font-normal text-[14px] text-white"
            >
              Read
            </button>

            <RiDeleteBin6Line className="text-[#121212]" />
          </div>
        </div>

        <div className="border border-[#E7F0F8] w-78 ml-2 mt-6"></div>

        <div className="flex gap-4 mt-12">
          <img src={clock} alt="" />

          <div className="flex flex-col w-38.5">
            <h2 className="font-normal text-[14px] text-[#121212]">
              Unusual login detected
            </h2>

            <p className="font-normal text-[12px] text-[#73818C]">
              We detected an usual login detected from IP: 123.543.7899
            </p>
          </div>

          <div className="flex gap-4 items-center mt-2">
            <button
              className="bg-[#1890FF] w-14.5 h-8 rounded-lg border 
            border-[#E7F0F8] py-1.25 px-3 font-normal text-[14px] text-white"
            >
              Read
            </button>

            <RiDeleteBin6Line className="text-[#121212]" />
          </div>
        </div>

        <div className="border border-[#E7F0F8] w-78 ml-2 mt-6"></div>

        <div className="flex gap-4 mt-12">
          <img src={yellow} alt="" />

          <div className="flex flex-col w-38.5">
            <h2 className="font-normal text-[14px] text-[#121212]">
              High error rate in Batch processing
            </h2>

            <p className="font-normal text-[12px] text-[#73818C]">
              The error rate of batch processing has exceeded the threshold of
              5%.
            </p>
          </div>

          <div className="flex gap-4 items-center mt-2">
            <button
              className="bg-[#1890FF] w-14.5 h-8 rounded-lg border 
            border-[#E7F0F8] py-1.25 px-3 font-normal text-[14px] text-white"
            >
              Read
            </button>

            <RiDeleteBin6Line className="text-[#121212]" />
          </div>
        </div>

        <div className="border border-[#E7F0F8] w-78 ml-2 mt-6"></div>

        <div className="flex justify-between mt-8">
          <p className="border border-[#E7F0F8] w-31.5 h-8 rounded-lg py-1.25 px-3  font-normal text-[14px] text-[#121212] whitespace-nowrap">
            Mark all as read
          </p>
          <p className="font-medium text-[#1890FF] text-[14px]">
            View all alerts
          </p>
        </div>
      </div>
    </>
  );
};

export default Notification;
