import { useNavigate } from "react-router-dom";
import { IoChevronBack } from "react-icons/io5";
import google from "../assets/google analytics.svg";
import { IoArrowForwardOutline } from "react-icons/io5";
import slack from "../assets/Slack.svg";
import mail from "../assets/Gmail.svg";
import shopify from "../assets/shopify.svg"


const Integration = () => {
  const navigate = useNavigate();

  return (
    // The same pale grey-blue page background as the other app pages
    <div className="min-h-dvh w-full bg-[#F1F4F8]">
      <div className="p-6 pb-28 md:pb-10">
        {/* Goes back to the previous page */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex cursor-pointer items-center gap-2"
        >
          <IoChevronBack aria-hidden="true" />
          <h4 className="text-[12px] font-medium text-[#121212]">
            Integration Details
          </h4>
        </button>

        {/* The card: white with rounded corners and padding. It fills the width
            on every screen size and keeps your 654px minimum height. */}
        <div className="mt-8 flex min-h-163.5 w-full  flex-col gap-4 rounded-3xl bg-white p-4">
          <div className="flex flex-col gap-1">
            <h4 className="text-[14px] font-medium text-[#121212]">
              Integrations
            </h4>

            <p className="text-[14px] font-medium text-[#73818C]">
              Connect your tools and streamline your workflow.
            </p>
          </div>

          <div
            className="border border-[#1F6E3D] w-full h-46.25 rounded-2xl p-6
           gap-2.5 mt-4"
          >
            <div className="flex justify-between">
              <img src={google} alt="" />

              <p
                className="font-normal text-[12px] text-[#1F6E3D] 
              w-19.25 h-5.5 rounded-lg py-px px-2 bg-[#EBFFEE]"
              >
                Connected
              </p>
            </div>

            <div className="flex flex-col mt-3 gap-1.5">
              <h4 className="font-medium text-[16px] text-[#001837]">
                Google Analytics
              </h4>

              <p className="text-[#73818C] text-[14px] font-normal">
                Sync your website analytics data
              </p>
            </div>

            <div className="flex gap-2.5 border border-[#E7F0F8] rounded-lg py-1.25 px-3 bg-[#F8FAFC] w-27.25 h-8 text-[#121212] mt-4 items-center">
              <button className="font-normal text-[14px]">Configure</button>

              <IoArrowForwardOutline />
            </div>
          </div>

          <div
            className="border border-[#E7F0F8] w-full h-46.25 rounded-2xl p-6
           gap-2.5 mt-8"
          >
            <div className="flex justify-between">
              <img src={slack} alt="" />

              <p
                className="font-normal text-[12px] text-[#73818C] 
              w-24.75 h-5.5 rounded-lg py-px px-2 bg-[#E7F0F8] whitespace-nowrap"
              >
                Not Connected
              </p>
            </div>

            <div className="flex flex-col mt-3 gap-1.5">
              <h4 className="font-medium text-[16px] text-[#001837]">Slack</h4>

              <p className="text-[#73818C] text-[14px] font-normal">
                Receive notifications in your slack workspace
              </p>
            </div>

            <div className="flex gap-2.5 border border-[#E7F0F8] rounded-lg py-1.25 px-3 bg-[#F8FAFC] w-27.25 h-8 text-[#73818C] mt-4 items-center">
              <button className="font-normal text-[14px] ">Configure</button>

              <IoArrowForwardOutline />
            </div>
          </div>

          <div
            className="border border-[#E7F0F8] w-full h-46.25 rounded-2xl p-6
           gap-2.5 mt-8"
          >
            <div className="flex justify-between">
              <img src={mail} alt="" />

              <p
                className="font-normal text-[12px] text-[#73818C] 
              w-24.75 h-5.5 rounded-lg py-px px-2 bg-[#E7F0F8] whitespace-nowrap"
              >
                Not Connected
              </p>
            </div>

            <div className="flex flex-col mt-3 gap-1.5">
              <h4 className="font-medium text-[16px] text-[#001837]">
                MailChimp
              </h4>

              <p className="text-[#73818C] text-[14px] font-normal">
                Sync your customer data with email campaigns
              </p>
            </div>

            <div className="flex gap-2.5 border border-[#E7F0F8] rounded-lg py-1.25 px-3 bg-[#F8FAFC] w-27.25 h-8 text-[#73818C] mt-4 items-center">
              <button className="font-normal text-[14px] ">Configure</button>

              <IoArrowForwardOutline />
            </div>
          </div>

          <div
            className="border border-[#E7F0F8] w-full h-46.25 rounded-2xl p-6
           gap-2.5 mt-8"
          >
            <div className="flex justify-between">
              <img src={shopify} alt="" />

              <p
                className="font-normal text-[12px] text-[#73818C] 
              w-24.75 h-5.5 rounded-lg py-px px-2 bg-[#E7F0F8] whitespace-nowrap"
              >
                Not Connected
              </p>
            </div>

            <div className="flex flex-col mt-3 gap-1.5">
              <h4 className="font-medium text-[16px] text-[#001837]">
                Shopify
              </h4>

              <p className="text-[#73818C] text-[14px] font-normal">
                Import your e-commerce store data
              </p>
            </div>

            <div className="flex gap-2.5 border border-[#E7F0F8] rounded-lg py-1.25 px-3 bg-[#F8FAFC] w-27.25 h-8 text-[#73818C] mt-4 items-center">
              <button className="font-normal text-[14px] ">Configure</button>

              <IoArrowForwardOutline />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Integration;
