import { useState } from "react";
import { RiDeleteBin6Line } from "react-icons/ri";
import clock from "../assets/time.svg";
import check from "../assets/mark.svg";
import yellow from "../assets/yellow color.svg";
import { useUser } from "../layout/UserState";

const alerts = [
  {
    id: "usage-spike",
    icon: clock,
    title: "Usage spike detected in region west",
    text: "There was a 30% increase in data processing volume compared to the previous hours.",
  },
  {
    id: "maintenance",
    icon: check,
    title: "Scheduled Maintenance",
    text: "A scheduled maintenance is complete and system is fully operational.",
  },
  {
    id: "unusual-login",
    icon: clock,
    title: "Unusual login detected",
    text: "We detected an unusual login from IP: 123.543.7899",
  },
  {
    id: "batch-errors",
    icon: yellow,
    title: "High error rate in Batch processing",
    text: "The error rate of batch processing has exceeded the threshold of 5%.",
  },
];

// The ids of the alerts already read, saved in this browser for each account
const loadRead = (key: string): string[] => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return []; // broken data, or storage is blocked
  }
};

const Notification = () => {
  const user = useUser();
  const storageKey = `insightshub-read-alerts:${user?.email ?? "guest"}`;
  const [readIds, setReadIds] = useState(() => loadRead(storageKey));

  const allRead = alerts.every((alert) => readIds.includes(alert.id));

  const markRead = (ids: string[]) => {
    const next = [...new Set([...readIds, ...ids])];
    setReadIds(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // storage blocked: they stay read until the page is refreshed
    }
  };

  return (
    <div className="w-full max-w-3xl p-4 md:p-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-medium text-[20px] text-[#121212]">Alerts</h1>

        <p className="font-normal text-[12px] text-[#73818C]">
          Monitor performance metrics, trends, and insights in real time.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.25 mt-8">
        <button className="border h-8 text-white font-normal text-[14px] rounded-lg px-3 bg-[#1890FF]">
          All
        </button>
        <button className="font-normal text-[14px] text-[#73818C] h-8 rounded-lg border border-[#E7F0F8] px-3 bg-[#F8FAFC]">
          High priority ( 8 )
        </button>
        <button className="font-normal text-[14px] text-[#73818C] h-8 rounded-lg border border-[#E7F0F8] px-3 bg-[#F8FAFC]">
          Pending ( 4 )
        </button>
      </div>

      <ul className="mt-6">
        {alerts.map((alert) => {
          const isRead = readIds.includes(alert.id);

          return (
            <li
              key={alert.id}
              className="flex items-start gap-3 border-b border-[#E7F0F8] py-6 md:gap-4"
            >
              <img src={alert.icon} alt="" className="shrink-0" />

              <div className="min-w-0 flex-1">
                <h2
                  className={`font-normal text-[14px] ${isRead ? "text-[#73818C]" : "text-[#121212]"}`}
                >
                  {alert.title}
                </h2>
                <p className="font-normal text-[12px] text-[#73818C]">
                  {alert.text}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-3 md:gap-4">
                <button
                  type="button"
                  onClick={() => markRead([alert.id])}
                  disabled={isRead}
                  className="h-8 w-14.5 cursor-pointer rounded-lg border border-[#E7F0F8] bg-[#1890FF] text-[14px] font-normal text-white disabled:cursor-default disabled:bg-[#F8FAFC] disabled:text-[#73818C]"
                >
                  Read
                </button>

                <RiDeleteBin6Line className="text-[#121212]" />
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-8">
        <button
          type="button"
          onClick={() => markRead(alerts.map((alert) => alert.id))}
          disabled={allRead}
          className="h-8 cursor-pointer whitespace-nowrap rounded-lg border border-[#E7F0F8] px-3 text-[14px] font-normal text-[#121212] disabled:cursor-default disabled:opacity-50"
        >
          Mark all as read
        </button>
        <p className="font-medium text-[#1890FF] text-[14px]">
          View all alerts
        </p>
      </div>
    </div>
  );
};

export default Notification;
