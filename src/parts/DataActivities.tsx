import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type {
  ChangeEvent,
  KeyboardEvent as ReactKeyboardEvent,
  RefObject,
} from "react";
import { IoIosLink, IoIosSearch } from "react-icons/io";
import { IoClose } from "react-icons/io5";
import {
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiMoreHorizontal,
  FiCheckCircle,
} from "react-icons/fi";
import { GoCheck, GoChevronDown } from "react-icons/go";
import {
  LuArrowUpDown,
  LuDownload,
  LuEye,
  LuPencilLine,
  LuTrash2,
  LuSlidersHorizontal,
  LuUpload,
} from "react-icons/lu";
import { RiDeleteBin6Line } from "react-icons/ri";
import { MdOutlineModeEdit } from "react-icons/md";
import ex from "../assets/export.svg";
import { useRefreshState } from "../layout/useRefreshState";

// Tabs above the search. Every tab shows a count that tallies with the
// uploaded records (All = every record, the others = records with that status).
const tabs = [
  { id: "all", label: "All" },
  { id: "processed", label: "Processed" },
  { id: "processing", label: "Processing" },
];

// The record status each tab shows. "all" is missing on purpose: it shows
// every record.
const tabStatus: Record<string, string> = {
  processed: "Processed",
  processing: "Processing",
};

// ---- Records ----
// The list starts empty and is filled by the Upload button. It is saved in
// this browser until your backend is connected. (The Data page uses the same
// key, so both pages show the same records.)
const PAGE_SIZE = 10;
const STORAGE_KEY = "insighthub-records";
const TOAST_MS = 3500; // how long the notification stays up

const loadRows = (): DataRow[] => {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "[]",
    );
    return Array.isArray(saved) ? (saved as DataRow[]) : [];
  } catch {
    return [];
  }
};

// A new five digit ID that no record in the list is using
const createId = (rows: DataRow[]) => {
  let id = "";
  do {
    id = `#${Math.floor(10000 + Math.random() * 90000)}`;
  } while (rows.some((row) => row.id === id));
  return id;
};

const timeAgo = (time: number) => {
  const minutes = Math.floor((Date.now() - time) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
};

const formatDate = (time: number) =>
  new Date(time).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const formatClock = (time: number) =>
  new Date(time)
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .replace(/\s/g, "")
    .toLowerCase();

// File size in plain words: "812 B", "48.5 KB" or "2.3 MB"
const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

// The file type from a file name: "report.csv" becomes ".CSV"
const fileTypeOf = (name: string) => {
  const dot = name.lastIndexOf(".");
  return dot > 0 && dot < name.length - 1 ? name.slice(dot).toUpperCase() : "";
};

// Page numbers to show, with "…" where pages are skipped
const pageItems = (current: number, total: number): (number | string)[] => {
  const all = Array.from({ length: total }, (_, i) => i + 1);
  if (total <= 5) return all;
  const shown = all.filter(
    (n) => n === 1 || n === total || Math.abs(n - current) <= 1,
  );
  return shown.flatMap((n, i) =>
    i > 0 && n - shown[i - 1] > 1 ? [`dots-${n}`, n] : [n],
  );
};

// Table columns: all six on every screen once records exist (phones scroll
// sideways). The empty state shows only the first two on phones.
const tableColumns = ["ID", "Source", "Type", "Time", "Status", "Actions"];

/* ------------------------------- Data types -------------------------------- */

// The kinds of data this app handles (Google Analytics, Mailchimp, Shopify...).
// Used by the Type dropdown in the edit screen AND the Category filter, so
// change the list here and both update.
const dataTypes = [
  "Website Traffic",
  "Email Campaigns",
  "Sales & Orders",
  "Customer Data",
  "Revenue Reports",
  "Marketing Performance",
];

// The choices in the Data Source dropdown
const dataSourceOptions = [
  "Google Analytics",
  "Mailchimp",
  "Shopify",
  "Manual upload",
];

// Which connected app each type of data usually comes from. Choosing a Type
// fills the Data Source with this value (you can still change it), and it is
// also what older records fall back to.
const dataSources: Record<string, string> = {
  "Website Traffic": "Google Analytics",
  "Email Campaigns": "Mailchimp",
  "Sales & Orders": "Shopify",
  "Customer Data": "Shopify",
  "Revenue Reports": "Shopify",
  "Marketing Performance": "Google Analytics",
};

/* --------------------------------- Filters --------------------------------- */

type FilterId = "category" | "tags" | "status" | "date";

// What is ticked, per section. Example: { tags: ["Marketing", "Growth"] }
type Selection = Partial<Record<FilterId, string[]>>;

// The sections on the left and their options on the right (placeholders:
// replace the options with your real ones)
const filterSections: { id: FilterId; label: string; options: string[] }[] = [
  {
    id: "category",
    label: "Category",
    options: dataTypes,
  },
  {
    id: "tags",
    label: "Tags",
    options: [
      "Marketing",
      "Growth",
      "Sales",
      "Product",
      "Support",
      "Operations",
    ],
  },
  {
    id: "status",
    label: "Status",
    options: ["Processed", "Processing", "Failed"],
  },
  {
    id: "date",
    label: "Date Range",
    options: ["Today", "Last 7 days", "Last 30 days", "Last 90 days"],
  },
];

// Everything the Tab key can land on inside a modal
const FOCUSABLE =
  "button:not([disabled]), input, [tabindex]:not([tabindex='-1'])";

// How long the modals take to fade out before they are removed (milliseconds)
const CLOSE_MS = 200;

/* ------------------------------ Row actions menu ---------------------------- */

// Size of the menu that opens from the three dots (used to keep it on screen)
const MENU_WIDTH = 186;
const MENU_HEIGHT = 224;

type RowMenu = {
  rowId: string;
  top: number;
  left: number;
  trigger: HTMLButtonElement;
};

// The pop-ups are rendered in a portal on document.body, so they carry their
// own `group` + data-dark. Every dark value below follows that attribute.
const menuItemClass =
  "flex h-12 w-full cursor-pointer items-center gap-2 px-6 text-left text-[14px] font-normal outline-none hover:bg-[#F1F4F8] focus-visible:bg-[#F1F4F8] group-data-[dark=true]:hover:bg-[#1E2A38] group-data-[dark=true]:focus-visible:bg-[#1E2A38]";

/* ----------------------------- Edit Record modal ---------------------------- */

// Records saved before the file fields existed don't have dataSource,
// fileName, fileType or fileSize. They read as empty, and show "—" or the
// Type's usual source on the Record Details screen.
type RecordForm = {
  firstName: string;
  lastName: string;
  title: string;
  type: string;
  tags: string[];
  status: string;
  dataSource: string;
  fileName: string;
  fileType: string;
  fileSize: string;
};

// One line in the list
type DataRow = RecordForm & {
  id: string;
  createdAt: number;
  updatedAt: number;
};

type Toast = { title: string; message: string };

// What the edit screen opens with: empty fields, the tags Marketing and
// Growth, and the status Processed.
const initialRecord: RecordForm = {
  firstName: "",
  lastName: "",
  title: "",
  type: "",
  tags: ["Marketing", "Growth"],
  status: "Processed",
  dataSource: "",
  fileName: "",
  fileType: "",
  fileSize: "",
};

// Placeholder choices for the Tags dropdown: replace with your real ones
const recordTags = [
  "Marketing",
  "Growth",
  "Sales",
  "Product",
  "Support",
  "Operations",
];

// Colour of the status chip, in light and dark mode. The dark values follow
// the `group` + data-dark on the wrapper (or on the pop-up the chip is in).
const statusStyles: Record<string, string> = {
  Processed:
    "bg-[#E8F7EE] text-[#237A3B] group-data-[dark=true]:bg-[#0F2B1C] group-data-[dark=true]:text-[#4ADE80]",
  Processing:
    "bg-[#FFF7E0] text-[#B7791F] group-data-[dark=true]:bg-[#33290F] group-data-[dark=true]:text-[#F5C451]",
  Failed:
    "bg-[#FDECEC] text-[#E74C3C] group-data-[dark=true]:bg-[#3A1717] group-data-[dark=true]:text-[#FF7A70]",
};

// Used for any status that is not in the list above
const statusFallback =
  "bg-[#F1F4F8] text-[#52647A] group-data-[dark=true]:bg-[#1E2A38] group-data-[dark=true]:text-[#8A97A6]";

/* --------------------------- Dark mode card looks --------------------------- */
// The Data Activity card has no border in dark mode. It stands out from the
// page with its own surface colour and a soft shadow instead. Every `group-
// data-[dark=true]` value follows the data-dark on the wrapper below, so it
// agrees with your light / dark toggle.

// A soft shadow that lifts the card off the dark page
const darkCardShadow =
  "group-data-[dark=true]:shadow-[0_12px_40px_-12px_rgba(0,0,0,0.65)]";

// The main card
const cardClass = `w-full rounded-3xl border border-[#E7F0F8] bg-white p-4 md:rounded-2xl md:p-6 group-data-[dark=true]:border-0 group-data-[dark=true]:bg-[#0F1620] ${darkCardShadow}`;

// Main text colour in dark mode
const darkText = "group-data-[dark=true]:text-[#F1F4F8]";

// Quiet grey text (and icons) in dark mode
const darkMuted = "group-data-[dark=true]:text-[#8A97A6]";

// Buttons and boxes on the card: a soft surface instead of a border
const darkSoftButton =
  "group-data-[dark=true]:border-transparent group-data-[dark=true]:bg-[#1A2432] group-data-[dark=true]:text-[#F1F4F8] group-data-[dark=true]:hover:bg-[#243244]";

const searchIconClass = `pointer-events-none absolute top-2 left-2.5 text-[#73818C] ${darkMuted}`;
// Inputs use text-base (16px): iPhones zoom in on anything smaller
const searchInputClass =
  "block h-8 w-full min-w-0 rounded-lg border border-[#E7F0F8] px-8 py-1.25 text-base leading-5 font-normal text-[#121212] outline-none placeholder:text-[#73818C] focus:border-[#1890FF] group-data-[dark=true]:border-transparent group-data-[dark=true]:bg-[#1A2432] group-data-[dark=true]:text-[#F1F4F8] group-data-[dark=true]:placeholder:text-[#6B7A8C] group-data-[dark=true]:focus:border-[#6DB6FF]";

// The grey bar with the column names
const tableHeadClass =
  "border border-[#F0F5FF] bg-[#F8FAFC] group-data-[dark=true]:border-transparent group-data-[dark=true]:bg-[#16202C]";
const columnNameClass = `text-[14px] font-medium text-[#171A1C] ${darkText}`;
const sortIconClass = darkMuted;

const labelClass =
  "text-[14px] font-medium leading-5 text-[#121212] group-data-[dark=true]:text-[#F1F4F8]";
const fieldClass =
  "h-11 w-full min-w-0 rounded-xl border border-transparent bg-[#F1F4F8] px-4 text-base font-normal text-[#121212] outline-none placeholder:text-[#C6CCD3] focus:border-[#1890FF] group-data-[dark=true]:bg-[#1A2432] group-data-[dark=true]:text-[#F1F4F8] group-data-[dark=true]:placeholder:text-[#6B7A8C] group-data-[dark=true]:focus:border-[#6DB6FF]";

// Chips shown under the Tags dropdown and under the filter search
const chipClass =
  "flex h-6 items-center gap-1.5 rounded-md bg-[#E6F4FF] pr-1.5 pl-2.5 text-[12px] font-normal text-[#1890FF] group-data-[dark=true]:bg-[#12315A] group-data-[dark=true]:text-[#6DB6FF]";
const chipRemoveClass =
  "flex cursor-pointer items-center text-[#121212] group-data-[dark=true]:text-[#F1F4F8]";

// The same choices as Status in the filters
const statusOptions =
  filterSections.find((item) => item.id === "status")?.options ?? [];

// Status chip colours on the Record Details screen
const detailStatusStyles: Record<string, string> = {
  Processed:
    "bg-[#EBFFEE] text-[#009951] group-data-[dark=true]:bg-[#0F2B1C] group-data-[dark=true]:text-[#4ADE80]",
  Processing:
    "bg-[#FFF7E0] text-[#B7791F] group-data-[dark=true]:bg-[#33290F] group-data-[dark=true]:text-[#F5C451]",
  Failed:
    "bg-[#FDECEC] text-[#E74C3C] group-data-[dark=true]:bg-[#3A1717] group-data-[dark=true]:text-[#FF7A70]",
};

// Shared styles for the Record Details screen. Every colour has a light value
// and a dark value (used when the app is in dark mode), so the screen follows
// the toggle switch.
const detailMuted =
  "text-[14px] font-normal text-[#73818C] group-data-[dark=true]:text-[#8A97A6]";
const detailLabel =
  "text-[14px] font-normal text-[#121212] group-data-[dark=true]:text-[#F1F4F8]";
const detailValue =
  "mt-3 text-[14px] font-medium text-[#121212] group-data-[dark=true]:text-[#F1F4F8]";
const detailDivider =
  "mt-5 border-t border-[#E7F0F8] group-data-[dark=true]:border-[#1E2A38]";
const detailTag =
  "h-5.5 w-fit whitespace-nowrap rounded-lg border border-transparent bg-[#DAEBFF] px-2 py-px text-[12px] font-normal leading-5 text-[#0073FF] group-data-[dark=true]:bg-[#12315A] group-data-[dark=true]:text-[#6DB6FF]";
const detailChip =
  "mt-3 inline-block h-5.5 w-fit whitespace-nowrap rounded-lg border border-transparent px-2 py-px text-[12px] font-normal leading-5";

// The three tabs on the Record Details screen
type DetailTab = "overview" | "metadata" | "changelog";

const detailTabs: { id: DetailTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "metadata", label: "Metadata" },
  { id: "changelog", label: "Change Log" },
];

// Puts a popup in the browser's "top layer", which is above everything on the
// page, including the layout's footer, whatever z-index the footer has
const toTopLayer = (el: HTMLElement | null) => {
  if (!el?.showPopover || el.matches(":popover-open")) return;
  el.setAttribute("popover", "manual");
  el.showPopover();
};

/* ------------------------------- Select box -------------------------------- */
// The "Select" boxes in the edit screen. The list slides down and fades in,
// and slides back up when it closes.
//   single:   picking an option fills the box and closes the list
//   multiple: picking toggles the option and the list stays open. The chosen
//             options are shown as chips under the box.
// It sits inside a pop-up that has `group` + data-dark, so the dark colours
// below follow the theme.

type SelectFieldProps = {
  id: string;
  options: string[];
  selected: string[];
  placeholder: string;
  multiple?: boolean;
  onToggle: (option: string) => void;
};

const SelectField = ({
  id,
  options,
  selected,
  placeholder,
  multiple = false,
  onToggle,
}: SelectFieldProps) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLUListElement>(null);

  // A multiple box always shows "Select": its choices appear as chips below
  const shown = multiple ? "" : (selected[0] ?? "");

  // Tapping anywhere outside closes the list
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Scrolls the screen a little if the list opens below the visible area
  useEffect(() => {
    if (open) {
      panelRef.current?.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative"
      // Escape closes the list first, not the whole screen
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-xl border bg-[#F1F4F8] px-4 text-left text-base font-normal outline-none transition-colors group-data-[dark=true]:bg-[#1A2432] ${
          open
            ? "border-[#1890FF] group-data-[dark=true]:border-[#6DB6FF]"
            : "border-transparent focus-visible:border-[#1890FF] group-data-[dark=true]:focus-visible:border-[#6DB6FF]"
        }`}
      >
        <span
          className={`truncate ${
            shown
              ? "text-[#121212] group-data-[dark=true]:text-[#F1F4F8]"
              : "text-[#C6CCD3] group-data-[dark=true]:text-[#6B7A8C]"
          }`}
        >
          {shown || placeholder}
        </span>
        <FiChevronDown
          aria-hidden="true"
          className={`size-4 shrink-0 text-[#121212] transition-transform duration-200 group-data-[dark=true]:text-[#F1F4F8] ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <ul
        ref={panelRef}
        id={`${id}-list`}
        className={`absolute top-full left-0 z-20 mt-1.5 max-h-48 w-full origin-top overflow-y-auto rounded-xl bg-[#F8FAFC] p-1.5 transition-[opacity,transform,visibility] duration-200 ease-out group-data-[dark=true]:border group-data-[dark=true]:border-[#2A3A4F] group-data-[dark=true]:bg-[#1A2432] ${
          open
            ? "visible translate-y-0 opacity-100"
            : "pointer-events-none invisible -translate-y-2 opacity-0"
        }`}
      >
        {options.map((option) => {
          const chosen = selected.includes(option);

          return (
            <li key={option}>
              <button
                type="button"
                aria-pressed={chosen}
                onClick={() => {
                  onToggle(option);
                  if (!multiple) {
                    setOpen(false);
                    triggerRef.current?.focus();
                  }
                }}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[14px] font-normal hover:bg-[#E7F0F8] group-data-[dark=true]:hover:bg-[#243244] ${
                  chosen
                    ? "text-[#1890FF] group-data-[dark=true]:text-[#6DB6FF]"
                    : "text-[#121212] group-data-[dark=true]:text-[#F1F4F8]"
                }`}
              >
                <span className="truncate">{option}</span>
                {chosen && (
                  <GoCheck aria-hidden="true" className="size-4 shrink-0" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

/* --------------------------- Theme detection hook --------------------------- */
// Tells whether the app is showing its dark theme right now. It does not guess
// from the computer's setting or from a class name: it looks at the colour the
// page background is actually painted with, so it always agrees with your
// toggle switch, however the toggle is built.

const isDarkColor = (color: string) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;
  ctx.fillStyle = "#ffffff"; // fallback if the colour can't be read
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  if (a === 0) return false;
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
};

const useIsDark = (ref: RefObject<HTMLElement | null>) => {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const read = () =>
      setDark(isDarkColor(getComputedStyle(el).backgroundColor));
    read();

    // Re-read when the toggle changes a class or attribute anywhere on the page
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ["class", "data-theme", "data-mode", "style"],
    });

    // Re-read when a colour transition finishes, and when the system changes
    el.addEventListener("transitionend", read);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", read);
    window.addEventListener("storage", read);

    return () => {
      observer.disconnect();
      el.removeEventListener("transitionend", read);
      media.removeEventListener("change", read);
      window.removeEventListener("storage", read);
    };
  }, [ref]);

  return dark;
};

/* ============================ Data Activities ============================== */

type DataActivitiesProps = {
  // Whether the data source has been connected (owned by the Home page).
  // Still passed in by the Home page, but the card no longer changes its look
  // with it: with no records it always shows the same empty state.
  connected: boolean;
  // Called when "Connect a data source" is pressed
  onConnect: () => void;
  // Tells the Home page when a record is open, so it can hide the dashboard
  // cards above while the Record Details screen is showing
  onRecordOpenChange?: (open: boolean) => void;
};

const DataActivities = ({
  onConnect,
  onRecordOpenChange,
}: DataActivitiesProps) => {
  const [activeTab, setActiveTab] = useRefreshState(
    "activities-activeTab",
    "all",
  );
  const [page, setPage] = useRefreshState("activities-page", 1);

  // This wrapper paints the page colour, so the dark-mode check can read it
  const rootRef = useRef<HTMLDivElement>(null);
  const isDark = useIsDark(rootRef);

  // ---- The list ----
  const [rows, setRows] = useState<DataRow[]>(loadRows);
  const hasRows = rows.length > 0;

  // How many records each tab holds. These always tally with the saved list,
  // so they change when you upload, edit a status, or delete.
  const tabCount = (id: string) =>
    id === "all"
      ? rows.length
      : rows.filter((row) => row.status === tabStatus[id]).length;

  // The records the selected tab shows, then split into pages of 10
  const tabRows =
    activeTab === "all"
      ? rows
      : rows.filter((row) => row.status === tabStatus[activeTab]);
  const totalPages = Math.max(1, Math.ceil(tabRows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = tabRows.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const activeTabLabel = tabs.find((tab) => tab.id === activeTab)?.label ?? "";

  // ---- Record Details screen (opened by the three dots) ----
  const [viewedId, setViewedId] = useRefreshState<string | null>(
    "activities-viewedId",
    null,
  );
  const [detailTab, setDetailTab] = useRefreshState<DetailTab>(
    "activities-detailTab",
    "overview",
  );
  const viewed = rows.find((row) => row.id === viewedId);
  const recordOpen = viewed !== undefined;

  // ---- Delete modal and notification ----
  const [deleteId, setDeleteId] = useRefreshState<string | null>(
    "activities-deleteId",
    null,
  );
  const [toast, setToast] = useState<Toast | null>(null);
  const cancelDeleteRef = useRef<HTMLButtonElement>(null);
  const confirmDeleteRef = useRef<HTMLButtonElement>(null);
  const deleteOpenerRef = useRef<HTMLElement | null>(null);

  // ---- Menu under the three dots ----
  const [rowMenu, setRowMenu] = useState<RowMenu | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const editOpenerRef = useRef<HTMLElement | null>(null);

  // ---- Filters modal ----
  const [filtersMounted, setFiltersMounted] = useRefreshState(
    "activities-filtersMounted",
    false,
  ); // on the page
  const [filtersShown, setFiltersShown] = useState(filtersMounted); // faded in
  const [applied, setApplied] = useRefreshState<Selection>(
    "activities-applied",
    {},
  ); // what Done saved
  const [draft, setDraft] = useRefreshState<Selection>("activities-draft", {}); // what is ticked right now
  const [activeSection, setActiveSection] = useRefreshState<FilterId>(
    "activities-activeSection",
    "tags",
  );
  const [query, setQuery] = useState("");

  const filtersButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---- Edit Record modal (opened by Upload and Edit) ----
  // null means a new upload, otherwise the id of the record being edited
  const [editingId, setEditingId] = useRefreshState<string | null>(
    "activities-editingId",
    null,
  );
  const [titleError, setTitleError] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const statusButtonRef = useRef<HTMLButtonElement>(null);
  const statusListRef = useRef<HTMLUListElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editMounted, setEditMounted] = useRefreshState(
    "activities-editMounted",
    false,
  ); // on the page
  const [editShown, setEditShown] = useState(editMounted); // faded in
  const [record, setRecord] = useRefreshState<RecordForm>(
    "activities-record",
    initialRecord,
  );

  const uploadButtonRef = useRef<HTMLButtonElement>(null);
  const editDialogRef = useRef<HTMLDivElement>(null);
  const editCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const appliedCount = Object.values(applied).reduce(
    (total, list) => total + (list?.length ?? 0),
    0,
  );

  // Every ticked option, shown as a chip under the search
  const chips = filterSections.flatMap((item) =>
    (draft[item.id] ?? []).map((value) => ({
      sectionId: item.id,
      value,
    })),
  );

  const section =
    filterSections.find((item) => item.id === activeSection) ??
    filterSections[0];
  const visibleOptions = section.options.filter((option) =>
    option.toLowerCase().includes(query.trim().toLowerCase()),
  );

  // Opens the menu under the dots, or above them near the bottom of the screen
  const toggleRowMenu = (rowId: string, trigger: HTMLButtonElement) => {
    if (rowMenu?.rowId === rowId) {
      setRowMenu(null);
      return;
    }
    const rect = trigger.getBoundingClientRect();
    const fitsBelow = rect.bottom + 8 + MENU_HEIGHT <= window.innerHeight;
    const top = fitsBelow ? rect.bottom + 8 : rect.top - 8 - MENU_HEIGHT;
    const left = Math.min(
      rect.left - 35,
      document.documentElement.clientWidth - MENU_WIDTH - 8,
    );
    setRowMenu({
      rowId,
      top: Math.max(8, top),
      left: Math.max(8, left),
      trigger,
    });
  };

  const openRecord = (id: string) => {
    setRowMenu(null);
    setDetailTab("overview"); // every record opens on Overview
    setViewedId(id);
    window.scrollTo(0, 0);
  };

  // Switching tab shows that tab's records, starting from the first page
  const selectTab = (id: string) => {
    setActiveTab(id);
    setPage(1);
    setRowMenu(null);
  };

  const openFilters = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setDraft(applied); // start from what was saved before
    setActiveSection("tags");
    setQuery("");
    setFiltersMounted(true);
    setFiltersShown(true);
  };

  // Cancel, Escape and tapping outside all close without saving
  const closeFilters = () => {
    setFiltersShown(false);
    closeTimer.current = setTimeout(() => setFiltersMounted(false), CLOSE_MS);
    filtersButtonRef.current?.focus();
  };

  const applyFilters = () => {
    setApplied(draft);
    // TODO: filter the table rows with `draft` once the data is connected
    closeFilters();
  };

  const toggleOption = (sectionId: FilterId, option: string) => {
    setDraft((prev) => {
      const current = prev[sectionId] ?? [];
      const next = current.includes(option)
        ? current.filter((item) => item !== option)
        : [...current, option];
      return { ...prev, [sectionId]: next };
    });
  };

  const handleDialogKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeFilters();
      return;
    }

    // Keeps the Tab key inside the modal while it is open
    if (e.key === "Tab") {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;

      if (e.shiftKey && (current === first || current === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && current === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  /* ---------------------------- Edit Record actions --------------------------- */

  // Upload opens an empty form, Edit opens it filled with that record. Older
  // records are merged over the empty form so the new file fields read as "".
  const openEdit = (opener: HTMLElement, row?: DataRow) => {
    editOpenerRef.current = opener; // focus goes back here on close
    if (editCloseTimer.current) clearTimeout(editCloseTimer.current);
    setRecord(row ? { ...initialRecord, ...row } : initialRecord);
    setEditingId(row?.id ?? null);
    setTitleError(false);
    setStatusOpen(false);
    setEditMounted(true);
    setEditShown(true);
  };

  // Cancel, Escape and tapping outside all close without saving
  const closeEdit = () => {
    setEditShown(false);
    editCloseTimer.current = setTimeout(() => setEditMounted(false), CLOSE_MS);
    editOpenerRef.current?.focus();
  };

  const saveRecord = () => {
    const title = record.title.trim();
    if (!title) {
      setTitleError(true);
      return;
    }
    // TODO: send `record` (and the chosen file itself) to your backend, and
    // only run the lines below once it succeeds
    const now = Date.now();
    const form: RecordForm = {
      firstName: record.firstName.trim(),
      lastName: record.lastName.trim(),
      title,
      type: record.type,
      tags: record.tags,
      status: record.status,
      dataSource: record.dataSource,
      fileName: record.fileName,
      fileType: record.fileType,
      fileSize: record.fileSize,
    };

    if (editingId) {
      setRows((prev) =>
        prev.map((row) =>
          row.id === editingId ? { ...row, ...form, updatedAt: now } : row,
        ),
      );
      setToast({
        title: "Record updated successfully.",
        message: "Your record details have been updated successfully",
      });
    } else {
      const added = {
        ...form,
        id: createId(rows),
        createdAt: now,
        updatedAt: now,
      };
      setRows((prev) => [added, ...prev]); // newest first
      setPage(1);
      setToast({
        title: "Record uploaded successfully.",
        message: "Your record has been added to the list",
      });
    }
    closeEdit();
  };

  const openDelete = (id: string, opener: HTMLElement) => {
    deleteOpenerRef.current = opener;
    setDeleteId(id);
  };

  const closeDelete = () => {
    setDeleteId(null);
    deleteOpenerRef.current?.focus();
  };

  const confirmDelete = () => {
    // TODO: delete on your backend, and only run the lines below once it
    // succeeds
    setRows((prev) => prev.filter((row) => row.id !== deleteId));
    setDeleteId(null);
    setViewedId(null); // back to the list
    setToast({
      title: "Record deleted successfully.",
      message: "Your record has been deleted successfully",
    });
  };

  const handleDeleteKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeDelete();
      return;
    }
    // Tab moves between the two buttons only
    if (e.key === "Tab") {
      e.preventDefault();
      const next =
        document.activeElement === cancelDeleteRef.current
          ? confirmDeleteRef
          : cancelDeleteRef;
      next.current?.focus();
    }
  };

  const updateRecord = (
    field: "firstName" | "lastName" | "title",
    value: string,
  ) => setRecord((prev) => ({ ...prev, [field]: value }));

  const toggleTag = (tag: string) =>
    setRecord((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter((item) => item !== tag)
        : [...prev.tags, tag],
    }));

  // Choosing a file fills in its name, type (like .CSV) and size (like 2.3 MB)
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // TODO: keep `file` and send it to your backend when the record is saved
    setRecord((prev) => ({
      ...prev,
      fileName: file.name,
      fileType: fileTypeOf(file.name),
      fileSize: formatFileSize(file.size),
    }));
    e.target.value = ""; // lets you choose the same file again later
  };

  const removeFile = () =>
    setRecord((prev) => ({
      ...prev,
      fileName: "",
      fileType: "",
      fileSize: "",
    }));

  const handleEditKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeEdit();
      return;
    }

    // Keeps the Tab key inside the modal while it is open
    if (e.key === "Tab") {
      const dialog = editDialogRef.current;
      if (!dialog) return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;

      if (e.shiftKey && (current === first || current === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && current === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  // Tells the Home page when a record is open or closed
  useEffect(() => {
    onRecordOpenChange?.(recordOpen);
  }, [recordOpen, onRecordOpenChange]);

  // The row menu closes on Escape, Tab, a tap outside, scrolling or resizing
  useEffect(() => {
    if (!rowMenu) return;
    menuRef.current?.querySelector("button")?.focus({ preventScroll: true });

    const close = () => setRowMenu(null);
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (menuRef.current?.contains(target)) return;
      if (rowMenu.trigger.contains(target)) return; // the dots toggle it
      close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" && e.key !== "Tab") return;
      e.preventDefault();
      close();
      rowMenu.trigger.focus();
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [rowMenu]);

  // While the filters modal is open: the page behind it can't scroll, and focus
  // moves into it
  useEffect(() => {
    if (!filtersMounted) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, [filtersMounted]);

  // Same for the edit modal
  useEffect(() => {
    if (!editMounted) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    editDialogRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, [editMounted]);

  // Brings the status choices into view when they open
  useEffect(() => {
    if (!statusOpen) return;
    statusListRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [statusOpen]);

  // Same for the delete modal: focus starts on Cancel
  useEffect(() => {
    if (deleteId === null) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelDeleteRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, [deleteId]);

  // Keeps the list after a refresh
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
    } catch {
      // Storage is full or blocked: the list still works until you leave
    }
  }, [rows]);

  // The notification goes away on its own
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  // Clear a pending close timer if the page is left
  useEffect(() => {
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      if (editCloseTimer.current) clearTimeout(editCloseTimer.current);
    };
  }, []);

  return (
    // `group` + data-dark let every part of the card follow the light / dark
    // toggle. The background class stays: the dark-mode check reads its colour.
    <div
      ref={rootRef}
      data-dark={isDark}
      className="group w-full min-w-0 bg-[#F1F4F8]"
    >
      {/* The three dots swap the table for the Record Details screen */}
      {viewed ? (
        <div data-dark={isDark} className="group pb-8">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewedId(null)}
              aria-label="Back"
              className="flex cursor-pointer items-center text-[#121212] group-data-[dark=true]:text-[#F1F4F8]"
            >
              <FiChevronLeft aria-hidden="true" />
            </button>

            <h4 className="text-[14px] font-medium text-[#00132B] group-data-[dark=true]:text-[#F1F4F8]">
              Record Details
            </h4>
          </div>

          <div
            className={`mt-6 w-full rounded-3xl border border-transparent bg-white p-4 group-data-[dark=true]:bg-[#0F1620] ${darkCardShadow}`}
          >
            {/* Header: id, title, type, tags and status */}
            <div className="min-h-73.5 w-full rounded-2xl bg-linear-to-b from-[#EEF3FA] from-30% to-[#CFE2FB] p-4 group-data-[dark=true]:from-[#16263D] group-data-[dark=true]:to-[#0F2F5C]">
              <h4 className="text-[12px] font-normal text-[#73818C] group-data-[dark=true]:text-[#8A97A6]">
                Record details · {viewed.id}
              </h4>
              <p className="mt-1 text-[20px] font-medium text-[#121212] group-data-[dark=true]:text-[#F1F4F8]">
                {viewed.title}
              </p>

              <p className={`${detailMuted} mt-4`}>Type</p>
              <p className="mt-3 text-[16px] font-medium text-[#121212] group-data-[dark=true]:text-[#F1F4F8]">
                {viewed.type || "—"}
              </p>

              <p className={`${detailMuted} mt-3`}>Tags</p>
              <div className="mt-4 flex flex-wrap gap-4">
                {viewed.tags.map((tag) => (
                  <p key={tag} className={detailTag}>
                    {tag}
                  </p>
                ))}
              </div>

              <p className={`${detailMuted} mt-2`}>Status</p>
              <p
                className={`${detailChip} ${
                  detailStatusStyles[viewed.status] ?? statusFallback
                }`}
              >
                {viewed.status}
              </p>
            </div>

            {/* Tabs: Overview, Metadata and Change Log */}
            <div
              role="tablist"
              aria-label="Record sections"
              className="mt-6 flex justify-between border-b border-[#E7F0F8] group-data-[dark=true]:border-[#1E2A38]"
            >
              {detailTabs.map((tab) => {
                const selected = detailTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setDetailTab(tab.id)}
                    className={`-mb-px cursor-pointer border-b-2 pb-2 text-[14px] font-medium outline-none ${
                      selected
                        ? "border-[#1890FF] text-[#1890FF]"
                        : "border-transparent text-[#73818C] group-data-[dark=true]:text-[#8A97A6]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Overview */}
            {detailTab === "overview" && (
              <>
                <div className="mt-6">
                  <h3 className={detailLabel}>Name</h3>
                  <p className={detailValue}>{viewed.title}</p>
                </div>

                <div className={detailDivider} />

                <div className="mt-6">
                  <h3 className={detailLabel}>Type</h3>
                  <p className={detailValue}>{viewed.type || "—"}</p>
                </div>

                <div className={detailDivider} />

                <div className="mt-6">
                  <h3 className={detailLabel}>Tags</h3>
                  <div className="mt-4 flex flex-wrap gap-4">
                    {viewed.tags.map((tag) => (
                      <p key={tag} className={detailTag}>
                        {tag}
                      </p>
                    ))}
                  </div>
                </div>

                <div className={detailDivider} />

                <div className="mt-6">
                  <h3 className={detailLabel}>Created by</h3>
                  <p className={detailValue}>
                    {`${viewed.firstName} ${viewed.lastName}`.trim() || "—"}
                  </p>
                </div>

                <div className={detailDivider} />

                <div className="mt-6">
                  <h3 className={detailLabel}>Created on</h3>
                  <p className={detailValue}>{formatDate(viewed.createdAt)}</p>
                </div>

                <div className={detailDivider} />

                <div className="mt-6">
                  <h3 className={detailLabel}>Last Updated</h3>
                  <p className={detailValue}>
                    {formatDate(viewed.updatedAt)} at{" "}
                    {formatClock(viewed.updatedAt)}
                  </p>
                </div>

                <div className={detailDivider} />

                <div className="mt-6">
                  <h3 className={detailMuted}>Status</h3>
                  <p
                    className={`${detailChip} ${
                      detailStatusStyles[viewed.status] ?? statusFallback
                    }`}
                  >
                    {viewed.status}
                  </p>
                </div>
              </>
            )}

            {/* Metadata: the same label / value / divider rows as Overview */}
            {detailTab === "metadata" && (
              <>
                <div className="mt-6">
                  <h3 className={detailLabel}>Name</h3>
                  <p className={detailValue}>{viewed.title}</p>
                </div>

                <div className={detailDivider} />

                <div className="mt-6">
                  <h3 className={detailLabel}>Data Source</h3>
                  <p className={detailValue}>
                    {viewed.dataSource || dataSources[viewed.type] || "—"}
                  </p>
                </div>

                <div className={detailDivider} />

                <div className="mt-6">
                  <h3 className={detailLabel}>File Type</h3>
                  <p className={detailValue}>{viewed.fileType || "—"}</p>
                </div>

                <div className={detailDivider} />

                <div className="mt-6">
                  <h3 className={detailLabel}>File Size</h3>
                  <p className={detailValue}>{viewed.fileSize || "—"}</p>
                </div>

                <div className={detailDivider} />

                <div className="mt-6">
                  <h3 className={detailLabel}>Data Schema Preview</h3>
                  {/* TODO: replace with the real schema from your backend */}
                  <pre
                    className={`${detailValue} overflow-x-auto whitespace-pre-wrap break-words font-sans font-normal`}
                  >
                    {JSON.stringify(
                      {
                        id: viewed.id,
                        type: viewed.type,
                        tags: viewed.tags,
                        status: viewed.status,
                      },
                      null,
                      2,
                    )}
                  </pre>
                </div>
              </>
            )}

            {/* Change Log: when the record was created and last changed */}
            {detailTab === "changelog" && (
              <>
                <div className="mt-6">
                  <h3 className={detailLabel}>Created</h3>
                  <p className={detailValue}>
                    {formatDate(viewed.createdAt)} at{" "}
                    {formatClock(viewed.createdAt)}
                  </p>
                </div>

                <div className={detailDivider} />

                <div className="mt-6">
                  <h3 className={detailLabel}>Last Updated</h3>
                  <p className={detailValue}>
                    {formatDate(viewed.updatedAt)} at{" "}
                    {formatClock(viewed.updatedAt)}
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="mt-6 flex w-full items-center justify-center gap-5 md:justify-start">
            <button
              type="button"
              onClick={(e) => openDelete(viewed.id, e.currentTarget)}
              className="flex h-8 w-[161.5px] cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#D9534F] bg-[#D9534F] px-3 py-1.25 text-white hover:bg-[#C9433F]"
            >
              <RiDeleteBin6Line aria-hidden="true" />
              <span className="text-[14px] font-normal">Delete</span>
            </button>
            <button
              type="button"
              onClick={(e) => openEdit(e.currentTarget, viewed)}
              className="flex h-8 w-[161.5px] cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#0050B3] bg-[#1890FF] px-3 py-1.25 text-white hover:bg-[#096DD9]"
            >
              <MdOutlineModeEdit aria-hidden="true" />
              <span className="text-[14px] font-normal">Edit</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          <section className={cardClass}>
            {hasRows ? (
              <>
                {/* Tabs: they scroll sideways on very narrow screens instead of wrapping.
                    Each tab shows how many uploaded records it holds. */}
                <div
                  role="tablist"
                  aria-label="Data status"
                  className="flex items-center gap-1 overflow-x-auto px-2 [scrollbar-width:none] md:px-0 [&::-webkit-scrollbar]:hidden"
                >
                  {tabs.map((tab) => {
                    const selected = activeTab === tab.id;

                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => selectTab(tab.id)}
                        className={`flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[14px] font-normal ${
                          selected
                            ? "bg-[#F1F4F8] text-[#121212] group-data-[dark=true]:bg-[#1A2432] group-data-[dark=true]:text-[#F1F4F8]"
                            : "text-[#52647A] hover:bg-[#F8FAFC] group-data-[dark=true]:text-[#8A97A6] group-data-[dark=true]:hover:bg-[#16202C]"
                        }`}
                      >
                        {tab.label}
                        <span className="tabular-nums">{tabCount(tab.id)}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Search and Filters */}
                <div className="mt-4 flex items-center gap-3">
                  <div className="relative min-w-0 flex-1 md:max-w-69.5 md:flex-none md:basis-69.5">
                    <IoIosSearch
                      aria-hidden="true"
                      className={searchIconClass}
                    />

                    <input
                      type="text"
                      placeholder="Search"
                      aria-label="Search"
                      className={searchInputClass}
                    />
                  </div>

                  {/* Opens the filters modal. A blue number shows how many are applied. */}
                  <button
                    ref={filtersButtonRef}
                    type="button"
                    aria-haspopup="dialog"
                    aria-expanded={filtersMounted}
                    onClick={openFilters}
                    className={`flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-[#E7F0F8] bg-white px-3 text-[14px] font-normal text-[#121212] hover:bg-[#F8FAFC] ${darkSoftButton}`}
                  >
                    <LuSlidersHorizontal
                      aria-hidden="true"
                      className="size-3.5"
                    />
                    Filters
                    {appliedCount > 0 && (
                      <span className="flex size-4 items-center justify-center rounded-full bg-[#1890FF] text-[10px] font-medium leading-none text-white">
                        {appliedCount}
                      </span>
                    )}
                  </button>
                </div>

                {/* Table: all six columns on every screen size. When the card is too
                    narrow, it scrolls left and right instead of squashing. */}
                <div className="mt-4 w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <div className="min-w-[900px]">
                    <div className={`grid grid-cols-6 ${tableHeadClass}`}>
                      {tableColumns.map((column) => (
                        <div
                          key={column}
                          className="flex items-center justify-between px-4 py-3 md:px-3"
                        >
                          <p className={columnNameClass}>{column}</p>
                          <LuArrowUpDown
                            aria-hidden="true"
                            className={sortIconClass}
                          />
                        </div>
                      ))}
                    </div>

                    {/* Rows: the records of the selected tab, 10 per page */}
                    {pageRows.map((row) => (
                      <div
                        key={row.id}
                        className={`grid grid-cols-6 items-center border-b border-[#E7F0F8] group-data-[dark=true]:border-[#1A2432] group-data-[dark=true]:hover:bg-[#131C28] ${
                          rowMenu?.rowId === row.id
                            ? "bg-[#F8FAFC] group-data-[dark=true]:bg-[#16202C]"
                            : ""
                        }`}
                      >
                        <p
                          className={`px-4 py-4 text-[14px] leading-5 text-[#121212] md:px-3 ${darkText}`}
                        >
                          {row.id}
                        </p>
                        <p
                          className={`truncate px-4 py-4 text-[14px] leading-5 text-[#121212] md:px-3 ${darkText}`}
                        >
                          {row.title}
                        </p>
                        <p
                          className={`px-3 py-4 text-[14px] leading-5 text-[#121212] ${darkText}`}
                        >
                          {row.type || "—"}
                        </p>
                        <p
                          className={`px-3 py-4 text-[14px] leading-5 text-[#121212] ${darkMuted}`}
                        >
                          {timeAgo(row.updatedAt)}
                        </p>
                        <div className="px-3 py-4">
                          <span
                            className={`inline-block rounded-md px-2 py-0.5 text-[12px] font-normal leading-5 ${
                              statusStyles[row.status] ?? statusFallback
                            }`}
                          >
                            {row.status}
                          </span>
                        </div>
                        <div className="px-3 py-3">
                          <button
                            type="button"
                            aria-label="Row actions"
                            aria-expanded={rowMenu?.rowId === row.id}
                            onClick={(e) =>
                              toggleRowMenu(row.id, e.currentTarget)
                            }
                            className={`flex size-8 cursor-pointer items-center justify-center rounded-lg text-[#121212] hover:bg-[#F1F4F8] ${darkText} group-data-[dark=true]:hover:bg-[#1A2432]`}
                          >
                            <FiMoreHorizontal aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Records exist, but none in the selected tab */}
                {tabRows.length === 0 && (
                  <p
                    className={`py-10 text-center text-[14px] font-normal text-[#73818C] ${darkMuted}`}
                  >
                    No {activeTabLabel.toLowerCase()} records.
                  </p>
                )}
              </>
            ) : (
              <>
                {/* No records yet: the empty state. It looks the same whether or
                    not a data source is connected. */}
                <div className="relative">
                  <IoIosSearch aria-hidden="true" className={searchIconClass} />

                  <input
                    type="text"
                    placeholder="Search"
                    aria-label="Search"
                    className={searchInputClass}
                  />
                </div>

                {/* Table header: ID and Source on phones, all six columns from
                    tablet up */}
                <div
                  className={`mt-4 grid grid-cols-2 md:grid-cols-6 ${tableHeadClass}`}
                >
                  {tableColumns.map((column, index) => (
                    <div
                      key={column}
                      className={`items-center justify-between px-4 py-3 md:px-3 ${
                        index < 2 ? "flex" : "hidden md:flex"
                      }`}
                    >
                      <p className={columnNameClass}>{column}</p>
                      <LuArrowUpDown
                        aria-hidden="true"
                        className={sortIconClass}
                      />
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex flex-col items-center justify-center gap-2 text-center">
                  <img
                    src={ex}
                    alt=""
                    className="h-40 w-40 min-[380px]:h-45 min-[380px]:w-45"
                  />

                  <p
                    className={`max-w-80 text-[14px] font-normal text-[#73818C] ${darkMuted}`}
                  >
                    No data available yet. Upload files or sync your data source
                    to get started.
                  </p>
                </div>

                {/* Buttons: stacked on phones, side by side from tablet up */}
                <div className="mt-6 flex flex-col items-center gap-4 md:flex-row md:justify-center md:gap-5">
                  {/* Opens the Edit Record Details screen */}
                  <button
                    ref={uploadButtonRef}
                    type="button"
                    aria-haspopup="dialog"
                    aria-expanded={editMounted}
                    onClick={(e) => openEdit(e.currentTarget)}
                    className={`flex h-8 w-31.25 cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#E7F0F8] bg-white px-3 py-1.25 text-[#121212] hover:bg-[#F8FAFC] ${darkSoftButton}`}
                  >
                    <span className="whitespace-nowrap text-[14px] font-normal">
                      Upload Now
                    </span>
                    <LuUpload aria-hidden="true" className="mt-0.5" />
                  </button>

                  <button
                    type="button"
                    onClick={onConnect}
                    className="flex h-8 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 py-1.25 text-white hover:bg-[#096DD9] md:w-auto"
                  >
                    <IoIosLink aria-hidden="true" />
                    <span className="text-[14px] font-normal">
                      Connect a data source
                    </span>
                  </button>
                </div>
              </>
            )}
          </section>

          {/* Upload and Export under the card, then the pages. Only once there
              are records. */}
          {hasRows && (
            <>
              <div
                data-connected
                className="mt-4 flex items-center gap-4 md:justify-end"
              >
                <button
                  ref={uploadButtonRef}
                  type="button"
                  aria-haspopup="dialog"
                  aria-expanded={editMounted}
                  onClick={(e) => openEdit(e.currentTarget)}
                  className="flex h-8 flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 py-1.25 text-[14px] font-normal text-white hover:bg-[#096DD9] md:flex-none"
                >
                  <LuUpload aria-hidden="true" />
                  Upload
                </button>

                <button
                  type="button"
                  className={`flex h-8 flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#E7F0F8] bg-[#F8FAFC] px-4 py-1.25 text-[14px] font-normal text-[#121212] hover:bg-[#F1F4F8] md:flex-none ${darkSoftButton}`}
                >
                  Export
                  <LuDownload aria-hidden="true" />
                </button>
              </div>

              <div
                data-connected
                className="mt-6 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  className={`hidden h-8 cursor-pointer items-center gap-3 rounded-lg border border-[#E7F0F8] bg-white px-3 text-[14px] font-normal text-[#121212] md:flex ${darkSoftButton}`}
                >
                  10/page
                  <GoChevronDown aria-hidden="true" className="size-3.5" />
                </button>

                <nav
                  aria-label="Pagination"
                  className="flex w-full items-center justify-between gap-2 md:w-auto md:justify-end"
                >
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setPage(currentPage - 1)}
                    className={`h-8 cursor-pointer rounded-lg px-3 text-[14px] font-normal text-[#121212] disabled:cursor-not-allowed disabled:opacity-50 ${darkText}`}
                  >
                    <span className="md:hidden">Prev</span>
                    <span className="hidden md:inline">Previous</span>
                  </button>

                  {pageItems(currentPage, totalPages).map((item) =>
                    typeof item === "string" ? (
                      <span
                        key={item}
                        aria-hidden="true"
                        className={`px-2 text-[14px] text-[#121212] ${darkText}`}
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        aria-current={currentPage === item ? "page" : undefined}
                        onClick={() => setPage(item)}
                        className={`h-8 min-w-8 cursor-pointer rounded-lg px-2 text-[14px] font-normal ${
                          currentPage === item
                            ? "border border-[#1890FF] bg-white text-[#1890FF] group-data-[dark=true]:bg-[#12315A] group-data-[dark=true]:text-[#6DB6FF]"
                            : `text-[#121212] ${darkText}`
                        }`}
                      >
                        {item}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setPage(currentPage + 1)}
                    className={`h-8 cursor-pointer rounded-lg px-3 text-[14px] font-normal text-[#121212] disabled:cursor-not-allowed disabled:opacity-50 ${darkText}`}
                  >
                    Next
                  </button>
                </nav>
              </div>
            </>
          )}
        </>
      )}

      {/* ----------------------------- Row actions menu ---------------------------- */}
      {rowMenu &&
        !recordOpen &&
        createPortal(
          <div
            ref={menuRef}
            data-dark={isDark}
            style={{ top: rowMenu.top, left: rowMenu.left, width: MENU_WIDTH }}
            className="group fixed z-[9999] overflow-hidden rounded-3xl border border-[#E7F0F8] bg-white py-2 data-[dark=true]:border-[#1E2A38] data-[dark=true]:bg-[#0F1620]"
          >
            <button
              type="button"
              onClick={() => openRecord(rowMenu.rowId)}
              className={`${menuItemClass} text-[#121212] group-data-[dark=true]:text-[#F1F4F8]`}
            >
              <LuEye aria-hidden="true" className="size-4" />
              View records
            </button>

            <button
              type="button"
              onClick={() => {
                setRowMenu(null);
                openEdit(
                  rowMenu.trigger,
                  rows.find((row) => row.id === rowMenu.rowId),
                );
              }}
              className={`${menuItemClass} text-[#121212] group-data-[dark=true]:text-[#F1F4F8]`}
            >
              <LuPencilLine aria-hidden="true" className="size-4" />
              Edit records
            </button>

            <button
              type="button"
              // TODO: download this record from your backend
              onClick={() => setRowMenu(null)}
              className={`${menuItemClass} text-[#121212] group-data-[dark=true]:text-[#F1F4F8]`}
            >
              <LuDownload aria-hidden="true" className="size-4" />
              Download
            </button>

            <div className="mx-4 my-2 border-t border-[#E7F0F8] group-data-[dark=true]:border-[#1E2A38]" />

            <button
              type="button"
              onClick={() => {
                setRowMenu(null);
                openDelete(rowMenu.rowId, rowMenu.trigger);
              }}
              className={`${menuItemClass} text-[#E74C3C] group-data-[dark=true]:text-[#FF7A70]`}
            >
              <LuTrash2 aria-hidden="true" className="size-4" />
              Delete
            </button>
          </div>,
          document.body,
        )}

      {/* ------------------------------ Filters modal ------------------------------ */}
      {filtersMounted &&
        createPortal(
          <div
            // Tapping the dark area outside the modal cancels
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeFilters();
            }}
            ref={toTopLayer}
            data-dark={isDark}
            className={`group fixed inset-0 z-[9999] m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 text-[#121212] flex items-center justify-center bg-[#121212]/60 p-4 transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none ${
              filtersShown ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="filters-title"
              tabIndex={-1}
              onKeyDown={handleDialogKeyDown}
              className={`flex max-h-[calc(100dvh-2rem)] w-full max-w-[400px] flex-col overflow-hidden rounded-3xl bg-white outline-none transition-[opacity,transform] duration-200 starting:scale-95 starting:opacity-0 motion-reduce:transition-none group-data-[dark=true]:bg-[#0F1620] ${
                filtersShown ? "scale-100 opacity-100" : "scale-95 opacity-0"
              }`}
            >
              {/* Title, search and the ticked options */}
              <div className="shrink-0 border-b border-[#E7F0F8] px-6 pt-6 pb-4 group-data-[dark=true]:border-[#1E2A38]">
                <h2
                  id="filters-title"
                  className="text-[20px] font-medium leading-7 text-[#121212] group-data-[dark=true]:text-[#F1F4F8]"
                >
                  Filters
                </h2>

                <div className="relative mt-6">
                  <IoIosSearch
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2 left-2.5 text-[#73818C] group-data-[dark=true]:text-[#8A97A6]"
                  />

                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search"
                    aria-label="Search filters"
                    className="block h-8 w-full min-w-0 rounded-lg border border-[#E7F0F8] px-8 py-1.25 text-base leading-5 font-normal text-[#121212] outline-none placeholder:text-[#73818C] focus:border-[#1890FF] group-data-[dark=true]:border-[#1E2A38] group-data-[dark=true]:bg-[#1A2432] group-data-[dark=true]:text-[#F1F4F8] group-data-[dark=true]:placeholder:text-[#6B7A8C] group-data-[dark=true]:focus:border-[#6DB6FF]"
                  />
                </div>

                {chips.length > 0 && (
                  <div className="mt-6 flex items-start justify-between gap-3">
                    <ul className="flex min-w-0 flex-wrap gap-2">
                      {chips.map((chip) => (
                        <li
                          key={`${chip.sectionId}-${chip.value}`}
                          className={chipClass}
                        >
                          {chip.value}
                          <button
                            type="button"
                            onClick={() =>
                              toggleOption(chip.sectionId, chip.value)
                            }
                            aria-label={`Remove ${chip.value}`}
                            className={chipRemoveClass}
                          >
                            <IoClose aria-hidden="true" size={12} />
                          </button>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => setDraft({})}
                      className="shrink-0 cursor-pointer text-[14px] font-normal leading-6 text-[#73818C] hover:text-[#121212] group-data-[dark=true]:text-[#8A97A6] group-data-[dark=true]:hover:text-[#F1F4F8]"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {/* Sections on the left, options on the right */}
              <div className="flex h-80 min-h-40 min-w-0 flex-1">
                <div
                  role="tablist"
                  aria-label="Filter sections"
                  aria-orientation="vertical"
                  className="w-[55%] shrink-0 overflow-y-auto px-6 py-4"
                >
                  {filterSections.map((item) => {
                    const active = item.id === activeSection;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setActiveSection(item.id);
                          setQuery("");
                        }}
                        className={`flex h-9.5 w-full cursor-pointer items-center justify-between gap-2 text-left text-[14px] font-normal ${
                          active
                            ? "text-[#1890FF] group-data-[dark=true]:text-[#6DB6FF]"
                            : "text-[#121212] group-data-[dark=true]:text-[#F1F4F8]"
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        <FiChevronRight
                          aria-hidden="true"
                          className="size-4 shrink-0 text-[#121212] group-data-[dark=true]:text-[#F1F4F8]"
                        />
                      </button>
                    );
                  })}
                </div>

                <div
                  role="tabpanel"
                  aria-label={section.label}
                  className="min-w-0 flex-1 overflow-y-auto border-l border-[#E7F0F8] px-6 py-4 group-data-[dark=true]:border-[#1E2A38]"
                >
                  {visibleOptions.map((option) => {
                    const checked = (draft[section.id] ?? []).includes(option);

                    return (
                      <label
                        key={option}
                        className="flex h-9 cursor-pointer items-center gap-2"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOption(section.id, option)}
                          className="peer sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={`flex size-4 shrink-0 items-center justify-center rounded-[4px] border bg-white peer-focus-visible:ring-2 peer-focus-visible:ring-[#1890FF] group-data-[dark=true]:bg-[#1A2432] ${
                            checked
                              ? "border-[#1890FF] text-[#1890FF] group-data-[dark=true]:border-[#6DB6FF] group-data-[dark=true]:text-[#6DB6FF]"
                              : "border-[#C6CCD3] group-data-[dark=true]:border-[#3A4A5E]"
                          }`}
                        >
                          {checked && <GoCheck size={12} />}
                        </span>
                        <span className="min-w-0 truncate text-[12px] font-normal text-[#121212] group-data-[dark=true]:text-[#F1F4F8]">
                          {option}
                        </span>
                      </label>
                    );
                  })}

                  {visibleOptions.length === 0 && (
                    <p className="pt-2 text-[12px] font-normal text-[#73818C] group-data-[dark=true]:text-[#8A97A6]">
                      Nothing matches your search.
                    </p>
                  )}
                </div>
              </div>

              {/* Cancel and Done */}
              <div className="flex shrink-0 justify-end gap-4 border-t border-[#E7F0F8] px-6 pt-6 pb-10 group-data-[dark=true]:border-[#1E2A38]">
                <button
                  type="button"
                  onClick={closeFilters}
                  className="h-8 cursor-pointer rounded-lg border border-[#E7F0F8] bg-white px-4 text-[14px] font-normal text-[#121212] hover:bg-[#F8FAFC] group-data-[dark=true]:border-[#1E2A38] group-data-[dark=true]:bg-[#1A2432] group-data-[dark=true]:text-[#F1F4F8] group-data-[dark=true]:hover:bg-[#243244]"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={applyFilters}
                  className="h-8 cursor-pointer rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 text-[14px] font-normal text-white hover:bg-[#096DD9]"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* ---------------------------- Edit Record modal ---------------------------- */}
      {editMounted &&
        createPortal(
          <div
            // Tapping the dark area outside the modal cancels. On phones the card
            // sits at the bottom of the screen like a sheet; from tablet up it is
            // centred.
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeEdit();
            }}
            ref={toTopLayer}
            data-dark={isDark}
            className={`group fixed inset-0 z-[9999] m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 text-[#121212] flex items-end justify-center bg-[#121212]/60 transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none md:items-center md:p-4 ${
              editShown ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              ref={editDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-title"
              tabIndex={-1}
              onKeyDown={handleEditKeyDown}
              className={`flex max-h-[calc(100dvh-1rem)] w-full flex-col overflow-hidden rounded-t-[32px] bg-white outline-none transition-[opacity,transform] duration-200 starting:translate-y-6 starting:opacity-0 motion-reduce:transition-none md:max-w-[400px] md:rounded-[32px] !border-0 !shadow-none group-data-[dark=true]:bg-[#0F1620] ${
                editShown
                  ? "translate-y-0 opacity-100"
                  : "translate-y-6 opacity-0"
              }`}
            >
              {/* Title */}
              <div className="shrink-0 px-4 pt-4.5">
                <h2
                  id="edit-title"
                  className="text-[16px] font-medium leading-6 text-[#121212] group-data-[dark=true]:text-[#F1F4F8]"
                >
                  Edit Record Details
                </h2>
                <p className="mt-1 text-[14px] font-normal leading-5 text-[#73818C] group-data-[dark=true]:text-[#8A97A6]">
                  Make changes and save when ready.
                </p>
              </div>

              {/* The form: it scrolls when the screen is too short for all of it */}
              <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-10 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveRecord();
                  }}
                  className="flex flex-col gap-6"
                >
                  {/* First name + last name */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex min-w-0 flex-col gap-2">
                      <label htmlFor="edit-first-name" className={labelClass}>
                        First Name
                      </label>
                      <input
                        id="edit-first-name"
                        type="text"
                        autoComplete="given-name"
                        placeholder="First Name"
                        value={record.firstName}
                        onChange={(e) =>
                          updateRecord("firstName", e.target.value)
                        }
                        className={fieldClass}
                      />
                    </div>

                    <div className="flex min-w-0 flex-col gap-2">
                      <label htmlFor="edit-last-name" className={labelClass}>
                        Last Name
                      </label>
                      <input
                        id="edit-last-name"
                        type="text"
                        autoComplete="family-name"
                        placeholder="Last Name"
                        value={record.lastName}
                        onChange={(e) =>
                          updateRecord("lastName", e.target.value)
                        }
                        className={fieldClass}
                      />
                    </div>
                  </div>

                  {/* Report title */}
                  <div className="flex flex-col gap-2">
                    <label htmlFor="edit-title-field" className={labelClass}>
                      Report Title
                    </label>
                    <input
                      id="edit-title-field"
                      type="text"
                      placeholder="Enter Report Title"
                      value={record.title}
                      aria-invalid={titleError}
                      onChange={(e) => {
                        setTitleError(false);
                        updateRecord("title", e.target.value);
                      }}
                      className={fieldClass}
                    />
                    {titleError && (
                      <p
                        role="alert"
                        className="text-[12px] text-[#E74C3C] group-data-[dark=true]:text-[#FF7A70]"
                      >
                        Enter a report title to save.
                      </p>
                    )}
                  </div>

                  {/* Type: pick one. It also fills the Data Source if that is
                      still empty. */}
                  <div className="flex flex-col gap-2">
                    <label htmlFor="edit-type" className={labelClass}>
                      Type
                    </label>
                    <SelectField
                      id="edit-type"
                      options={dataTypes}
                      selected={record.type ? [record.type] : []}
                      placeholder="Select"
                      onToggle={(option) =>
                        setRecord((prev) => ({
                          ...prev,
                          type: option,
                          dataSource:
                            prev.dataSource || dataSources[option] || "",
                        }))
                      }
                    />
                  </div>

                  {/* Data Source: where the data comes from */}
                  <div className="flex flex-col gap-2">
                    <label htmlFor="edit-source" className={labelClass}>
                      Data Source
                    </label>
                    <SelectField
                      id="edit-source"
                      options={dataSourceOptions}
                      selected={record.dataSource ? [record.dataSource] : []}
                      placeholder="Select"
                      onToggle={(option) =>
                        setRecord((prev) => ({ ...prev, dataSource: option }))
                      }
                    />
                  </div>

                  {/* File: choosing one fills in the file type and file size */}
                  <div className="flex flex-col gap-2">
                    <label htmlFor="edit-file" className={labelClass}>
                      File
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.xlsx,.xls,.json,.pdf,.txt"
                      onChange={handleFileChange}
                      className="hidden"
                      tabIndex={-1}
                    />
                    <button
                      id="edit-file"
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`${fieldClass} flex cursor-pointer items-center justify-between gap-2 text-left`}
                    >
                      <span
                        className={`truncate ${
                          record.fileName
                            ? "text-[#121212] group-data-[dark=true]:text-[#F1F4F8]"
                            : "text-[#C6CCD3] group-data-[dark=true]:text-[#6B7A8C]"
                        }`}
                      >
                        {record.fileName || "Choose file"}
                      </span>
                      <LuUpload
                        aria-hidden="true"
                        className="size-4 shrink-0 text-[#121212] group-data-[dark=true]:text-[#F1F4F8]"
                      />
                    </button>

                    {record.fileName && (
                      <div className="flex items-center justify-between gap-3">
                        <p className="min-w-0 truncate text-[12px] font-normal text-[#73818C] group-data-[dark=true]:text-[#8A97A6]">
                          {[record.fileType, record.fileSize]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        <button
                          type="button"
                          onClick={removeFile}
                          className="shrink-0 cursor-pointer text-[12px] font-normal text-[#E74C3C] hover:underline group-data-[dark=true]:text-[#FF7A70]"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Tags: pick several. The chosen ones show as chips below. */}
                  <div className="flex flex-col gap-2">
                    <label htmlFor="edit-tags" className={labelClass}>
                      Tags
                    </label>
                    <SelectField
                      id="edit-tags"
                      multiple
                      options={recordTags}
                      selected={record.tags}
                      placeholder="Select"
                      onToggle={toggleTag}
                    />
                  </div>

                  {record.tags.length > 0 && (
                    <ul className="flex flex-wrap gap-x-4 gap-y-2">
                      {record.tags.map((tag) => (
                        <li key={tag} className={chipClass}>
                          {tag}
                          <button
                            type="button"
                            onClick={() => toggleTag(tag)}
                            aria-label={`Remove ${tag}`}
                            className={chipRemoveClass}
                          >
                            <IoClose aria-hidden="true" size={12} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Status: tap it to choose. The choices open underneath. */}
                  <div
                    className="flex flex-col gap-2"
                    // Escape closes the choices first, not the whole screen
                    onKeyDown={(e) => {
                      if (e.key === "Escape" && statusOpen) {
                        e.stopPropagation();
                        setStatusOpen(false);
                        statusButtonRef.current?.focus();
                      }
                    }}
                  >
                    <p className={labelClass}>Status</p>
                    <button
                      ref={statusButtonRef}
                      type="button"
                      aria-label={`Status: ${record.status}`}
                      aria-expanded={statusOpen}
                      onClick={() => setStatusOpen((prev) => !prev)}
                      className={`flex h-6 w-fit cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[12px] font-normal ${
                        statusStyles[record.status] ?? statusFallback
                      }`}
                    >
                      {record.status}
                      <FiChevronDown
                        aria-hidden="true"
                        className={`size-3.5 transition-transform duration-200 ${
                          statusOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {statusOpen && (
                      <ul
                        ref={statusListRef}
                        className="w-full rounded-xl bg-[#F8FAFC] p-1.5 group-data-[dark=true]:border group-data-[dark=true]:border-[#2A3A4F] group-data-[dark=true]:bg-[#1A2432]"
                      >
                        {statusOptions.map((option) => {
                          const chosen = record.status === option;

                          return (
                            <li key={option}>
                              <button
                                type="button"
                                aria-pressed={chosen}
                                onClick={() => {
                                  setRecord((prev) => ({
                                    ...prev,
                                    status: option,
                                  }));
                                  setStatusOpen(false);
                                  statusButtonRef.current?.focus();
                                }}
                                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[14px] font-normal hover:bg-[#E7F0F8] group-data-[dark=true]:hover:bg-[#243244] ${
                                  chosen
                                    ? "text-[#1890FF] group-data-[dark=true]:text-[#6DB6FF]"
                                    : "text-[#121212] group-data-[dark=true]:text-[#F1F4F8]"
                                }`}
                              >
                                {option}
                                {chosen && (
                                  <GoCheck
                                    aria-hidden="true"
                                    className="size-4 shrink-0"
                                  />
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </form>
              </div>

              {/* Cancel and Save Changes */}
              <div className="flex shrink-0 justify-end gap-5 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={closeEdit}
                  className="h-8 cursor-pointer rounded-lg bg-[#F1F4F8] px-4 text-[14px] font-normal text-[#121212] hover:bg-[#E7F0F8] group-data-[dark=true]:bg-[#1A2432] group-data-[dark=true]:text-[#F1F4F8] group-data-[dark=true]:hover:bg-[#243244]"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={saveRecord}
                  className="h-8 cursor-pointer rounded-lg bg-[#1890FF] px-4 text-[14px] font-normal text-white hover:bg-[#096DD9]"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* -------------------------------- Delete modal ------------------------------ */}
      {deleteId !== null &&
        createPortal(
          <div
            // A sheet at the bottom on phones, centred from tablet up
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeDelete();
            }}
            ref={toTopLayer}
            data-dark={isDark}
            className="group fixed inset-0 z-[9999] m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 text-[#121212] flex items-end justify-center bg-[#121212]/60 transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none md:items-center md:p-4"
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-title"
              aria-describedby="delete-text"
              onKeyDown={handleDeleteKeyDown}
              className="flex w-full flex-col items-center rounded-t-3xl bg-white p-4 text-center transition-transform duration-200 starting:translate-y-6 motion-reduce:transition-none group-data-[dark=true]:bg-[#0F1620] md:max-w-[375px] md:rounded-3xl"
            >
              <span className="flex size-16 items-center justify-center rounded-full bg-[#FDE3E3] text-[#D9534F] group-data-[dark=true]:bg-[#3A1717] group-data-[dark=true]:text-[#FF7A70]">
                <LuTrash2 aria-hidden="true" className="size-6" />
              </span>

              <h2
                id="delete-title"
                className="mt-6 text-[16px] font-medium leading-6 text-[#121212] group-data-[dark=true]:text-[#F1F4F8]"
              >
                Delete your record?
              </h2>

              <p
                id="delete-text"
                className="mt-4 text-[14px] font-normal leading-[22px] text-[#73818C] group-data-[dark=true]:text-[#8A97A6]"
              >
                This will permanently delete all your records and related data.
                Once deleted, this action cannot be undone.
              </p>

              <div className="mt-10 flex w-full gap-5">
                <button
                  ref={cancelDeleteRef}
                  type="button"
                  onClick={closeDelete}
                  className="h-8 flex-1 cursor-pointer rounded-lg border border-[#E7F0F8] bg-white text-[14px] font-normal text-[#121212] hover:bg-[#F8FAFC] group-data-[dark=true]:border-[#1E2A38] group-data-[dark=true]:bg-[#1A2432] group-data-[dark=true]:text-[#F1F4F8] group-data-[dark=true]:hover:bg-[#243244]"
                >
                  Cancel
                </button>

                <button
                  ref={confirmDeleteRef}
                  type="button"
                  onClick={confirmDelete}
                  className="h-8 flex-1 cursor-pointer rounded-lg border border-[#D9534F] bg-[#D9534F] text-[14px] font-normal text-white hover:bg-[#C9433F]"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* ------------------------------- Notification ------------------------------- */}
      {toast &&
        createPortal(
          <div
            role="status"
            data-dark={isDark}
            className="group fixed top-4 right-4 left-4 z-[10000] flex items-start gap-3 rounded-xl border border-[#E7F0F8] bg-white p-4 transition-[opacity,transform] duration-200 starting:-translate-y-3 starting:opacity-0 motion-reduce:transition-none data-[dark=true]:border-[#1E2A38] data-[dark=true]:bg-[#0F1620] md:left-auto md:w-[375px]"
          >
            <FiCheckCircle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-[#121212] group-data-[dark=true]:text-[#F1F4F8]"
            />
            <div>
              <p className="text-[14px] font-medium leading-5 text-[#121212] group-data-[dark=true]:text-[#F1F4F8]">
                {toast.title}
              </p>
              <p className="mt-1 text-[14px] font-normal leading-5 text-[#73818C] group-data-[dark=true]:text-[#8A97A6]">
                {toast.message}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default DataActivities;
