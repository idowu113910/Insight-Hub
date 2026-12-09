import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import NavBar from "../parts/NavBar";
import { IoIosLink, IoIosSearch } from "react-icons/io";
import { IoClose } from "react-icons/io5";
import {
  FiChevronDown,
  FiChevronRight,
  FiMoreHorizontal,
} from "react-icons/fi";
import { GoChevronDown } from "react-icons/go";
import { GoCheck } from "react-icons/go";
import {
  LuArrowUpDown,
  LuDownload,
  LuSlidersHorizontal,
  LuUpload,
} from "react-icons/lu";
import ex from "../assets/export.svg";
import gsap from "gsap";
import { saveConnected, useConnected } from "../parts/Connection";

// Tabs above the search. Only "All" shows a count, like the design.
const tabs = [
  { id: "all", label: "All", count: 0 },
  { id: "processed", label: "Processed" },
  { id: "processing", label: "Processing" },
];

// ---- Sample data (shown once Connect is pressed) ----
// All of this comes from your backend once it is connected.
const TOTAL_RECORDS = 345; // the number next to "All"
const TOTAL_PAGES = 10;
const COUNT_TIME = 1.6; // seconds the number takes to count up

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const dataRows = Array.from({ length: 10 }, () => ({
  id: "#12456",
  source: "API Integration",
  type: "User Data",
  time: "2 hours ago",
  status: "Processed",
}));

// Table columns: ID and Source on phones, all six from 768px up
const tableColumns = ["ID", "Source", "Type", "Time", "Status", "Actions"];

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
    options: ["User Data", "Analytics", "System Logs", "API Calls"],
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

/* ----------------------------- Edit Record modal ---------------------------- */

type RecordForm = {
  firstName: string;
  lastName: string;
  title: string;
  type: string;
  tags: string[];
  status: string;
};

// What the edit screen opens with. It is copied from your design: empty
// fields, the tags Marketing and Growth, and the status Processed.
// When your data is connected, open it with the real record instead.
const initialRecord: RecordForm = {
  firstName: "",
  lastName: "",
  title: "",
  type: "",
  tags: ["Marketing", "Growth"],
  status: "Processed",
};

// Placeholder choices for the two dropdowns: replace with your real ones
const recordTypes = ["User Data", "Analytics", "System Logs", "API Calls"];
const recordTags = [
  "Marketing",
  "Growth",
  "Sales",
  "Product",
  "Support",
  "Operations",
];

// Colour of the status chip. Only "Processed" is in your design: the other
// two are placeholders.
const statusStyles: Record<string, string> = {
  Processed: "bg-[#E8F7EE] text-[#237A3B]",
  Processing: "bg-[#FFF7E0] text-[#B7791F]",
  Failed: "bg-[#FDECEC] text-[#E74C3C]",
};

const labelClass = "text-[14px] font-medium leading-5 text-[#121212]";
const fieldClass =
  "h-11 w-full min-w-0 rounded-xl border border-[#E7F0F8] bg-[#F8FAFC] px-4 text-[14px] font-normal text-[#121212] outline-none placeholder:text-[#C6CCD3] focus:border-[#1890FF]";

/* ------------------------------- Select box -------------------------------- */
// The "Select" boxes in the edit screen. The list slides down and fades in,
// and slides back up when it closes, like the dropdown on your chart.
//   single:   picking an option fills the box and closes the list
//   multiple: picking toggles the option and the list stays open. The chosen
//             options are shown as chips under the box, like your design.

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
        className={`flex h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-xl border bg-[#F8FAFC] px-4 text-left text-[14px] font-normal outline-none transition-colors ${
          open
            ? "border-[#1890FF]"
            : "border-[#E7F0F8] focus-visible:border-[#1890FF]"
        }`}
      >
        <span
          className={`truncate ${shown ? "text-[#121212]" : "text-[#C6CCD3]"}`}
        >
          {shown || placeholder}
        </span>
        <FiChevronDown
          aria-hidden="true"
          className={`size-4 shrink-0 text-[#121212] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <ul
        ref={panelRef}
        id={`${id}-list`}
        className={`absolute top-full left-0 z-20 mt-1.5 max-h-48 w-full origin-top overflow-y-auto rounded-xl border border-[#E7F0F8] bg-white p-1.5 shadow-[0_8px_24px_#040C4214] transition-[opacity,transform,visibility] duration-200 ease-out ${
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
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[14px] font-normal hover:bg-[#F1F4F8] ${
                  chosen ? "text-[#1890FF]" : "text-[#121212]"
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

// The footer comes from AppLayout. The top bar is rendered here.
const Data = () => {
  const [activeTab, setActiveTab] = useState("all");

  // ---- Connected state: shared with the Dashboard (same saved value) ----
  const connected = useConnected();
  // True only when Connect was pressed on this page, so the animation plays
  // then and not when you simply arrive here or refresh
  const [justConnected, setJustConnected] = useState(false);
  const [page, setPage] = useState(1);
  const rootRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  // ---- Filters modal ----
  const [filtersMounted, setFiltersMounted] = useState(false); // on the page
  const [filtersShown, setFiltersShown] = useState(false); // faded in
  const [applied, setApplied] = useState<Selection>({}); // what Done saved
  const [draft, setDraft] = useState<Selection>({}); // what is ticked right now
  const [activeSection, setActiveSection] = useState<FilterId>("tags");
  const [query, setQuery] = useState("");

  const filtersButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---- Edit Record modal (opened by the "Upload Now" button) ----
  const [editMounted, setEditMounted] = useState(false); // on the page
  const [editShown, setEditShown] = useState(false); // faded in
  const [record, setRecord] = useState<RecordForm>(initialRecord);

  const uploadButtonRef = useRef<HTMLButtonElement>(null);
  const editDialogRef = useRef<HTMLDivElement>(null);
  const editCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const appliedCount = Object.values(applied).reduce(
    (total, list) => total + (list?.length ?? 0),
    0,
  );

  // Every ticked option, shown as a chip under the search
  const chips = filterSections.flatMap((section) =>
    (draft[section.id] ?? []).map((value) => ({
      sectionId: section.id,
      value,
    })),
  );

  const section =
    filterSections.find((item) => item.id === activeSection) ??
    filterSections[0];
  const visibleOptions = section.options.filter((option) =>
    option.toLowerCase().includes(query.trim().toLowerCase()),
  );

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

  // Opens the edit screen with the values from the design
  const openEdit = () => {
    if (editCloseTimer.current) clearTimeout(editCloseTimer.current);
    setRecord(initialRecord);
    setEditMounted(true);
    setEditShown(true);
  };

  // Cancel, Escape and tapping outside all close without saving
  const closeEdit = () => {
    setEditShown(false);
    editCloseTimer.current = setTimeout(() => setEditMounted(false), CLOSE_MS);
    uploadButtonRef.current?.focus();
  };

  const saveRecord = () => {
    // TODO: send `record` to your backend, and close only after it succeeds
    closeEdit();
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

  // Clear a pending close timer if the page is left
  useEffect(() => {
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      if (editCloseTimer.current) clearTimeout(editCloseTimer.current);
    };
  }, []);

  const handleConnect = () => {
    // TODO: start your real data source connection here, and only run the
    // lines below once it succeeds.
    setJustConnected(true);
    saveConnected();
  };

  // Connect pressed here: the number counts up from 0, the rows slide in and
  // the buttons and pages fade in
  useEffect(() => {
    if (!connected || !justConnected) return;
    const el = countRef.current;

    if (prefersReducedMotion()) {
      if (el) el.textContent = String(TOTAL_RECORDS);
      return;
    }

    const ctx = gsap.context(() => {
      const counter = { value: 0 };
      gsap.to(counter, {
        value: TOTAL_RECORDS,
        duration: COUNT_TIME,
        ease: "power2.out",
        onUpdate: () => {
          if (el) el.textContent = String(Math.round(counter.value));
        },
      });

      gsap.from("[data-row]", {
        autoAlpha: 0,
        y: 14,
        duration: 0.45,
        ease: "power2.out",
        stagger: 0.05,
        delay: 0.2,
        clearProps: "transform,opacity,visibility",
      });

      gsap.from("[data-connected]", {
        autoAlpha: 0,
        y: 10,
        duration: 0.5,
        delay: 0.3,
        clearProps: "transform,opacity,visibility",
      });
    }, rootRef);

    return () => ctx.revert();
  }, [connected, justConnected]);

  return (
    <div ref={rootRef} className="min-h-dvh w-full bg-[#F1F4F8]">
      <NavBar />

      <div className="p-6">
        <h4 className="font-medium text-[20px] text-[#121212]">
          My Data Activities
        </h4>
      </div>

      {/* Data content: pb-28 keeps the card clear of the fixed footer */}
      <main className="px-4 pb-28">
        <section className="w-full rounded-3xl border border-[#E7F0F8] bg-white p-4 md:rounded-2xl md:p-6">
          {/* Tabs: they scroll sideways on very narrow screens instead of wrapping */}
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
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[14px] font-normal ${
                    selected
                      ? "bg-[#F1F4F8] text-[#121212]"
                      : "text-[#52647A] hover:bg-[#F8FAFC]"
                  }`}
                >
                  {tab.label}
                  {tab.count !== undefined && (
                    <span ref={tab.id === "all" ? countRef : undefined}>
                      {/* Arriving or refreshing after connecting shows the
                          final number at once. Pressing Connect here counts
                          up from 0 (see the effect above). */}
                      {tab.id === "all" && connected && !justConnected
                        ? TOTAL_RECORDS
                        : tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search and Filters */}
          <div className="mt-4 flex items-center gap-3">
            <div className="relative min-w-0 flex-1 md:max-w-69.5 md:flex-none md:basis-69.5">
              <IoIosSearch
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-2.5 text-[#73818C]"
              />

              <input
                type="text"
                placeholder="Search"
                aria-label="Search"
                className="block h-8 w-full min-w-0 rounded-lg border border-[#E7F0F8] px-8 py-1.25 text-[14px] font-normal text-[#121212] outline-none placeholder:text-[#73818C] focus:border-[#1890FF]"
              />
            </div>

            {/* Opens the filters modal. A blue number shows how many are applied. */}
            <button
              ref={filtersButtonRef}
              type="button"
              aria-haspopup="dialog"
              aria-expanded={filtersMounted}
              onClick={openFilters}
              className="flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-[#E7F0F8] bg-white px-3 text-[14px] font-normal text-[#121212] hover:bg-[#F8FAFC]"
            >
              <LuSlidersHorizontal aria-hidden="true" className="size-3.5" />
              Filters
              {appliedCount > 0 && (
                <span className="flex size-4 items-center justify-center rounded-full bg-[#1890FF] text-[10px] font-medium leading-none text-white">
                  {appliedCount}
                </span>
              )}
            </button>
          </div>

          {/* Table header. Phone: ID and Source only. Tablet and desktop: all six
              columns, and the table scrolls sideways if the card is too narrow
              instead of squashing. */}
          <div className="mt-4 overflow-x-auto">
            <div className="md:min-w-[900px]">
              <div className="grid grid-cols-2 border border-[#F0F5FF] bg-[#F8FAFC] md:grid-cols-6">
                {tableColumns.map((column, index) => (
                  <div
                    key={column}
                    className={`items-center justify-between px-4 py-3 md:px-3 ${
                      index >= 2 ? "hidden md:flex" : "flex"
                    }`}
                  >
                    <p className="text-[14px] font-medium text-[#171A1C]">
                      {column}
                    </p>
                    <LuArrowUpDown
                      aria-hidden="true"
                      className={index === 1 ? "hidden md:block" : ""}
                    />
                  </div>
                ))}
              </div>

              {/* Rows: sample data, only after Connect. 5 on phones, 10 from tablet up. */}
              {connected &&
                dataRows.map((row, index) => (
                  <div
                    key={index}
                    data-row
                    className={`grid-cols-2 items-center border-b border-[#E7F0F8] md:grid-cols-6 ${
                      index >= 5 ? "hidden md:grid" : "grid"
                    }`}
                  >
                    <p className="px-4 py-4 text-[14px] leading-5 text-[#121212] md:px-3">
                      {row.id}
                    </p>
                    <p className="px-4 py-4 text-[14px] leading-5 text-[#121212] md:px-3">
                      {row.source}
                    </p>
                    <p className="hidden px-3 py-4 text-[14px] leading-5 text-[#121212] md:block">
                      {row.type}
                    </p>
                    <p className="hidden px-3 py-4 text-[14px] leading-5 text-[#121212] md:block">
                      {row.time}
                    </p>
                    <div className="hidden px-3 py-4 md:block">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-[12px] font-normal leading-5 ${
                          statusStyles[row.status] ??
                          "bg-[#F1F4F8] text-[#52647A]"
                        }`}
                      >
                        {row.status}
                      </span>
                    </div>
                    <div className="hidden px-3 py-3 md:block">
                      <button
                        type="button"
                        aria-label="Row actions"
                        className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-[#121212] hover:bg-[#F1F4F8]"
                      >
                        <FiMoreHorizontal aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Before connecting: the empty state */}
          {!connected && (
            <>
              <div className="mt-6 flex flex-col items-center justify-center gap-2 text-center">
                <img
                  src={ex}
                  alt=""
                  className="h-40 w-40 min-[380px]:h-45 min-[380px]:w-45"
                />

                <p className="max-w-80 text-[14px] font-normal text-[#73818C]">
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
                  onClick={openEdit}
                  className="flex h-8 w-31.25 cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#E7F0F8] bg-white px-3 py-1.25 hover:bg-[#F8FAFC]"
                >
                  <span className="whitespace-nowrap text-[14px] font-normal text-[#121212]">
                    Upload Now
                  </span>
                  <LuUpload aria-hidden="true" className="mt-0.5" />
                </button>

                <button
                  type="button"
                  onClick={handleConnect}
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

        {/* After connecting: Upload and Export under the card, then the pages.
            The page numbers are sample numbers. */}
        {connected && (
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
                onClick={openEdit}
                className="flex h-8 flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 py-1.25 text-[14px] font-normal text-white hover:bg-[#096DD9] md:flex-none"
              >
                <LuUpload aria-hidden="true" />
                Upload
              </button>

              <button
                type="button"
                className="flex h-8 flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-lg bg-[#E7F0F8] px-4 py-1.25 text-[14px] font-normal text-[#121212] hover:bg-[#DCE8F3] md:flex-none"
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
                className="hidden h-8 cursor-pointer items-center gap-3 rounded-lg border border-[#E7F0F8] bg-white px-3 text-[14px] font-normal text-[#121212] md:flex"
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
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 cursor-pointer rounded-lg px-3 text-[14px] font-normal text-[#121212] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="md:hidden">Prev</span>
                  <span className="hidden md:inline">Previous</span>
                </button>

                {[1, 2, 3, 4, "…", TOTAL_PAGES].map((item) =>
                  item === "…" ? (
                    <span
                      key="dots"
                      aria-hidden="true"
                      className="px-2 text-[14px] text-[#121212]"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      aria-current={page === item ? "page" : undefined}
                      onClick={() => setPage(item as number)}
                      className={`h-8 min-w-8 cursor-pointer rounded-lg px-2 text-[14px] font-normal ${
                        item === 4 ? "hidden md:block" : ""
                      } ${
                        page === item
                          ? "border border-[#1890FF] bg-white text-[#1890FF]"
                          : "text-[#121212]"
                      }`}
                    >
                      {item}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  disabled={page === TOTAL_PAGES}
                  onClick={() => setPage((p) => Math.min(TOTAL_PAGES, p + 1))}
                  className="h-8 cursor-pointer rounded-lg px-3 text-[14px] font-normal text-[#121212] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </nav>
            </div>
          </>
        )}
      </main>

      {/* ------------------------------ Filters modal ------------------------------ */}
      {filtersMounted && (
        <div
          // Tapping the dark area outside the modal cancels
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeFilters();
          }}
          className={`fixed inset-0 z-50 flex items-center justify-center bg-[#121212]/60 p-4 transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none ${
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
            className={`flex max-h-[calc(100dvh-2rem)] w-full max-w-[400px] flex-col overflow-hidden rounded-3xl bg-white shadow-[0_0_40px_rgba(255,255,255,0.12)] outline-none transition-[opacity,transform] duration-200 starting:scale-95 starting:opacity-0 motion-reduce:transition-none ${
              filtersShown ? "scale-100 opacity-100" : "scale-95 opacity-0"
            }`}
          >
            {/* Title, search and the ticked options */}
            <div className="shrink-0 border-b border-[#E7F0F8] px-6 pt-6 pb-4">
              <h2
                id="filters-title"
                className="text-[20px] font-medium leading-7 text-[#121212]"
              >
                Filters
              </h2>

              <div className="relative mt-6">
                <IoIosSearch
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2 left-2.5 text-[#73818C]"
                />

                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search"
                  aria-label="Search filters"
                  className="block h-8 w-full min-w-0 rounded-lg border border-[#E7F0F8] px-8 py-1.25 text-[14px] font-normal text-[#121212] outline-none placeholder:text-[#73818C] focus:border-[#1890FF]"
                />
              </div>

              {chips.length > 0 && (
                <div className="mt-6 flex items-start justify-between gap-3">
                  <ul className="flex min-w-0 flex-wrap gap-2">
                    {chips.map((chip) => (
                      <li
                        key={`${chip.sectionId}-${chip.value}`}
                        className="flex h-6 items-center gap-1.5 rounded-md bg-[#E6F4FF] pr-1.5 pl-2.5 text-[12px] font-normal text-[#1890FF]"
                      >
                        {chip.value}
                        <button
                          type="button"
                          onClick={() =>
                            toggleOption(chip.sectionId, chip.value)
                          }
                          aria-label={`Remove ${chip.value}`}
                          className="flex cursor-pointer items-center text-[#121212]"
                        >
                          <IoClose aria-hidden="true" size={12} />
                        </button>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => setDraft({})}
                    className="shrink-0 cursor-pointer text-[14px] font-normal leading-6 text-[#73818C] hover:text-[#121212]"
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
                        active ? "text-[#1890FF]" : "text-[#121212]"
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      <FiChevronRight
                        aria-hidden="true"
                        className="size-4 shrink-0 text-[#121212]"
                      />
                    </button>
                  );
                })}
              </div>

              <div
                role="tabpanel"
                aria-label={section.label}
                className="min-w-0 flex-1 overflow-y-auto border-l border-[#E7F0F8] px-6 py-4"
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
                        className={`flex size-4 shrink-0 items-center justify-center rounded-[4px] border bg-white peer-focus-visible:ring-2 peer-focus-visible:ring-[#1890FF] ${
                          checked
                            ? "border-[#1890FF] text-[#1890FF]"
                            : "border-[#C6CCD3]"
                        }`}
                      >
                        {checked && <GoCheck size={12} />}
                      </span>
                      <span className="min-w-0 truncate text-[12px] font-normal text-[#121212]">
                        {option}
                      </span>
                    </label>
                  );
                })}

                {visibleOptions.length === 0 && (
                  <p className="pt-2 text-[12px] font-normal text-[#73818C]">
                    Nothing matches your search.
                  </p>
                )}
              </div>
            </div>

            {/* Cancel and Done */}
            <div className="flex shrink-0 justify-end gap-4 border-t border-[#E7F0F8] px-6 pt-6 pb-10">
              <button
                type="button"
                onClick={closeFilters}
                className="h-8 cursor-pointer rounded-lg border border-[#E7F0F8] bg-white px-4 text-[14px] font-normal text-[#121212] hover:bg-[#F8FAFC]"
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
        </div>
      )}

      {/* ---------------------------- Edit Record modal ---------------------------- */}
      {editMounted && (
        <div
          // Tapping the dark area outside the modal cancels. On phones the card
          // sits at the bottom of the screen like a sheet; from tablet up it is
          // centred.
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeEdit();
          }}
          className={`fixed inset-0 z-50 flex items-end justify-center bg-[#121212]/60 transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none md:items-center md:p-4 ${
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
            className={`flex max-h-[calc(100dvh-1rem)] w-full flex-col overflow-hidden rounded-t-[32px] bg-white shadow-[0_0_40px_rgba(255,255,255,0.12)] outline-none transition-[opacity,transform] duration-200 starting:translate-y-6 starting:opacity-0 motion-reduce:transition-none md:max-w-[400px] md:rounded-[32px] ${
              editShown
                ? "translate-y-0 opacity-100"
                : "translate-y-6 opacity-0"
            }`}
          >
            {/* Title */}
            <div className="shrink-0 px-4 pt-4.5">
              <h2
                id="edit-title"
                className="text-[16px] font-medium leading-6 text-[#121212]"
              >
                Edit Record Details
              </h2>
              <p className="mt-1 text-[14px] font-normal leading-5 text-[#73818C]">
                Make changes and save when ready.
              </p>
            </div>

            {/* The form: it scrolls when the screen is too short for all of it */}
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-10 pb-4">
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
                      onChange={(e) => updateRecord("lastName", e.target.value)}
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
                    onChange={(e) => updateRecord("title", e.target.value)}
                    className={fieldClass}
                  />
                </div>

                {/* Type: pick one */}
                <div className="flex flex-col gap-2">
                  <label htmlFor="edit-type" className={labelClass}>
                    Type
                  </label>
                  <SelectField
                    id="edit-type"
                    options={recordTypes}
                    selected={record.type ? [record.type] : []}
                    placeholder="Select"
                    onToggle={(option) =>
                      setRecord((prev) => ({ ...prev, type: option }))
                    }
                  />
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
                      <li
                        key={tag}
                        className="flex h-6 items-center gap-1.5 rounded-md bg-[#E6F4FF] pr-1.5 pl-2.5 text-[12px] font-normal text-[#1890FF]"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => toggleTag(tag)}
                          aria-label={`Remove ${tag}`}
                          className="flex cursor-pointer items-center text-[#121212]"
                        >
                          <IoClose aria-hidden="true" size={12} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Status: shown, not editable */}
                <div className="flex flex-col gap-2">
                  <p className={labelClass}>Status</p>
                  <span
                    className={`flex h-6 w-fit items-center rounded-md px-2.5 text-[12px] font-normal ${
                      statusStyles[record.status] ??
                      "bg-[#F1F4F8] text-[#52647A]"
                    }`}
                  >
                    {record.status}
                  </span>
                </div>
              </form>
            </div>

            {/* Cancel and Save Changes */}
            <div className="flex shrink-0 justify-end gap-5 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={closeEdit}
                className="h-8 cursor-pointer rounded-lg border border-[#E7F0F8] bg-white px-4 text-[14px] font-normal text-[#121212] hover:bg-[#F8FAFC]"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={saveRecord}
                className="h-8 cursor-pointer rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 text-[14px] font-normal text-white hover:bg-[#096DD9]"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Data;
