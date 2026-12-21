import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import type { IconType } from "react-icons";
import gsap from "gsap";
import NavBar from "../parts/NavBar";
// The bell with the Alerts screen. It is the same component the phone and
// tablet NavBar uses, so the bell works the same on desktop.
// If your file lives somewhere else, change this path.
import NotificationBell from "../parts/NotificationBell";
import SidebarToggle from "../layout/SidebarToggle";
import { FiAlertCircle, FiPieChart, FiTrendingUp } from "react-icons/fi";
import { GoCheck, GoChevronDown } from "react-icons/go";
import { LuArrowUpDown, LuDownload, LuSparkles } from "react-icons/lu";
import { IoIosSearch } from "react-icons/io";
import trend from "../assets/chart 2.svg";
import vol from "../assets/volume.svg";
import profile from "../assets/flash.svg";
import people from "../assets/friends.svg";
import dollar from "../assets/dollar sign 2.svg";
import heart from "../assets/heart.svg";
import { useRefreshState } from "../layout/useRefreshState";

/* ------------------------------ Sample data ------------------------------ */
// All of this is sample data. It comes from your backend once it is connected.

// How long the numbers count up (seconds)
const COUNT_TIME = 1.6;

// The five cards at the top. `to` is the number each card counts up to and
// `format` turns it into the text you see.
const stats: {
  id: number;
  title: string;
  to: number;
  format: (n: number) => string;
  icon: string;
}[] = [
  {
    id: 1,
    title: "Total Records",
    to: 123563,
    format: (n) => Math.round(n).toLocaleString("en-US"),
    icon: vol,
  },
  {
    id: 2,
    title: "Processing Speed",
    to: 2.5,
    format: (n) => n.toFixed(1),
    icon: profile,
  },
  {
    id: 3,
    title: "Active Users",
    to: 6563,
    format: (n) => Math.round(n).toString(),
    icon: people,
  },
  {
    id: 4,
    title: "Total Revenue",
    to: 124,
    format: (n) => `$${Math.round(n)}k`,
    icon: dollar,
  },
  {
    id: 5,
    title: "System Health",
    to: 98.4,
    format: (n) => `${n.toFixed(1)}%`,
    icon: heart,
  },
];

// The time range dropdown. The day names under the chart follow it.
// `fullLabels` are the names shown in the hover card, and `values` are the
// numbers shown in it (one per day name). Sample numbers: your backend sends
// the real ones.
const ranges = [
  {
    label: "Last 7 days",
    xLabels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    fullLabels: [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ],
    values: [62.4, 71.8, 55.2, 68.9, 74.3, 49.6, 38.5],
  },
  {
    label: "Last 30 days",
    xLabels: ["Week 1", "Week 2", "Week 3", "Week 4"],
    fullLabels: ["Week 1", "Week 2", "Week 3", "Week 4"],
    values: [58.2, 66.7, 61.4, 72.9],
  },
  {
    label: "Last 90 days",
    xLabels: ["Month 1", "Month 2", "Month 3"],
    fullLabels: ["Month 1", "Month 2", "Month 3"],
    values: [60.5, 68.3, 75.1],
  },
];

// The three tabs above the chart. They share the same numbers: picking a tab
// changes the colours of the page (see `themes` below), like your designs.
const metrics = [
  { id: "records", label: "Records" },
  { id: "success", label: "Success Rate" },
  { id: "errors", label: "Errors" },
];

// The two lines, copied from your design. Each point is [distance from the
// left in px on the 7-day chart, value in %]. The solid line is `current`, the
// dashed one `previous`. Sample numbers: your backend sends the real ones.
const CHART_WIDTH = 1180; // width of the 7-day chart in px
const current: [number, number][] = [
  [17, 68],
  [76, 75],
  [105, 74],
  [124, 54],
  [150, 55],
  [169, 58],
  [200, 60],
  [247, 62],
  [290, 72],
  [400, 70],
  [480, 66],
  [560, 70],
  [640, 78],
  [720, 74],
  [800, 80],
  [880, 83],
  [960, 81],
  [1040, 86],
  [1120, 88],
  [1163, 90],
];
const previous: [number, number][] = [
  [17, 52],
  [76, 73],
  [122, 73],
  [200, 72.5],
  [247, 71],
  [270, 71],
  [290, 76],
  [400, 77],
  [560, 75],
  [720, 79],
  [880, 80],
  [1040, 82],
  [1163, 84],
];

// Names sit this far apart, and the first one this far from the left (px)
const LABEL_GAP = 160;
const LABEL_START = 109;

/* ------------------------------- Animation ------------------------------- */

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The numbers count up only the first time the page is ever opened. After
// that they show their final values straight away. This is remembered in the
// browser (localStorage), and in memory as a backup if storage is blocked.
// To see the count-up again while testing, delete this key in your browser's
// dev tools (Application > Local Storage).
const COUNT_SEEN_KEY = "insightshub-analytics-counted";
let countSeenInMemory = false;

const hasSeenCount = () => {
  if (countSeenInMemory) return true;
  try {
    return localStorage.getItem(COUNT_SEEN_KEY) === "1";
  } catch {
    return false;
  }
};

const markCountSeen = () => {
  countSeenInMemory = true;
  try {
    localStorage.setItem(COUNT_SEEN_KEY, "1");
  } catch {
    // Storage is blocked: the in-memory flag above still covers this session
  }
};

// Counts from 0 up to `to` after `delay` seconds, but only when `animate` is
// true. When it is false the final number is shown straight away.
const CountUp = ({
  animate,
  to,
  format,
  delay = 0,
}: {
  animate: boolean;
  to: number;
  format: (n: number) => string;
  delay?: number;
}) => {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (!animate || prefersReducedMotion()) {
      el.textContent = format(to);
      return;
    }

    const counter = { value: 0 };
    el.textContent = format(0);
    const tween = gsap.to(counter, {
      value: to,
      duration: COUNT_TIME,
      delay,
      ease: "power2.out",
      onUpdate: () => {
        el.textContent = format(counter.value);
      },
    });
    return () => {
      tween.kill();
    };
  }, [animate, to, format, delay]);

  return <span ref={ref}>{animate ? format(0) : format(to)}</span>;
};

/* --------------------------------- Chart ---------------------------------- */

const Y_LABELS = [100, 75, 50, 25]; // the numbers on the left (in %)
const Y_MAX = 100;
const Y_MIN = 0;

type Point = [number, number]; // x and y, both in % of the chart area

// Turns the design's points into positions on the chart (in %). The chart is
// drawn to fit its box, so the same line stretches to any width.
const toPoints = (values: [number, number][]): Point[] =>
  values.map(([x, value]) => [
    (x / CHART_WIDTH) * 100,
    ((Y_MAX - value) / (Y_MAX - Y_MIN)) * 100,
  ]);

// A smooth curve through the points (used for both lines)
const smoothPath = (points: Point[]) => {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    d +=
      ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6}` +
      ` ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6}` +
      ` ${p2[0]} ${p2[1]}`;
  }
  return d;
};

/* -------------------- Performance chart: tablet + desktop -------------------- */
// The three curves are copied from your design (drawn on a canvas where the
// chart sits at x 303 to 976 and y 450 to 596). They are stretched to the width
// of the card.
const WIDE_VIEWBOX = "303 450 673 146";
const WIDE_BOX = { x: 303, y: 450, w: 673, h: 146 }; // the same box as numbers
const WIDE_Y_LABELS: [string, number][] = [
  ["90K", 13.4],
  ["80K", 39.4],
  ["70K", 65.4],
  ["60K", 91.4],
];
const WIDE_DARK_D =
  "M303 539.394L330.717 531.729C335.568 530.387 337.993 529.716 340.293 529.94C342.324 530.137 344.276 530.83 345.977 531.958C347.903 533.236 349.362 535.286 352.28 539.386L361.766 552.715C364.91 557.132 366.482 559.341 368.561 560.653C370.396 561.81 372.502 562.469 374.669 562.563C377.125 562.67 379.676 561.751 384.776 559.912L392.224 557.227C393.993 556.59 394.878 556.271 395.781 556.02C396.583 555.797 397.396 555.615 398.217 555.474C399.141 555.314 400.077 555.225 401.948 555.046L421.899 553.136C429.444 552.413 433.217 552.052 436.846 551.144C440.069 550.337 443.203 549.21 446.202 547.78C449.579 546.17 452.718 544.046 458.996 539.799L465.011 535.729C469.244 532.866 471.36 531.434 473.665 530.473C475.709 529.62 477.858 529.043 480.055 528.759C482.531 528.438 485.08 528.618 490.178 528.979L531.206 531.885C534.862 532.144 536.69 532.274 538.402 531.912C539.918 531.592 541.36 530.992 542.656 530.143C544.119 529.185 545.317 527.797 547.712 525.022L572.591 496.194C575.037 493.36 576.26 491.943 577.756 490.974C579.081 490.116 580.558 489.517 582.106 489.21C583.855 488.863 585.719 489.028 589.448 489.359L613.422 491.483C619.947 492.062 623.209 492.351 626.322 491.838C629.08 491.383 631.742 490.468 634.197 489.13C636.967 487.62 639.362 485.386 644.151 480.917L647.633 477.668C651.965 473.627 654.131 471.606 656.511 471.028C658.601 470.52 660.801 470.748 662.742 471.674C664.952 472.728 666.657 475.151 670.067 479.996L683.228 498.695C685.557 502.005 686.722 503.659 688.268 504.65C689.633 505.524 691.202 506.028 692.821 506.112C694.655 506.208 696.565 505.542 700.386 504.209L718.864 497.762C723.821 496.033 726.3 495.168 728.809 494.997C731.033 494.845 733.265 495.092 735.401 495.725C737.812 496.441 740.042 497.826 744.502 500.596L765.616 513.712C769.321 516.014 771.173 517.165 773.162 517.632C774.921 518.046 776.749 518.072 778.52 517.709C780.521 517.298 782.406 516.2 786.175 514.005L812.088 498.914C813.521 498.079 814.237 497.662 814.995 497.346C815.667 497.065 816.363 496.843 817.075 496.684C817.876 496.504 818.701 496.43 820.352 496.283L856.552 493.054";
const WIDE_DASH_D =
  "M303 564.737L303.521 564.355M896.898 466.081L896.296 466.262M305.603 562.826L306.644 562.062M308.727 560.533L309.768 559.769M311.85 558.24L312.892 557.476M314.974 555.947L316.015 555.183M318.098 553.654L319.139 552.89M321.222 551.361L322.263 550.597M324.345 549.068L325.387 548.304M327.469 546.775L328.51 546.01M330.593 544.482L331.634 543.717M333.716 542.189L334.758 541.424M336.84 539.896L337.881 539.131M339.964 537.603L341.005 536.838M343.088 535.31L343.608 534.927C343.793 534.792 343.981 534.662 344.172 534.537M346.614 533.302C347.042 533.142 347.479 533.005 347.922 532.893M350.633 532.516C350.861 532.51 351.089 532.509 351.318 532.515L351.955 532.533M354.503 532.601L355.776 532.635M358.324 532.704L359.598 532.738M362.145 532.806L363.419 532.84M365.967 532.909L367.24 532.943M369.788 533.012L371.062 533.046M373.609 533.114L374.883 533.148M377.431 533.217L378.704 533.251M381.252 533.319L382.526 533.354M385.073 533.422L386.347 533.456M388.895 533.525L390.168 533.559M392.716 533.627L393.99 533.662M396.537 533.73L397.174 533.747L397.817 533.78M400.389 533.914L401.675 533.98M404.247 534.114L405.533 534.18M408.105 534.314L409.391 534.381M411.963 534.514L413.249 534.581M415.821 534.714L417.107 534.781M419.679 534.914L420.965 534.981M423.537 535.114L424.823 535.181M427.395 535.314L428.681 535.381M431.253 535.514L432.539 535.581M435.111 535.714L436.397 535.781M438.968 535.914L440.254 535.981M442.826 536.114L444.112 536.181M446.684 536.314L447.327 536.348C447.497 536.356 447.666 536.362 447.836 536.364M449.862 536.22C450.197 536.169 450.53 536.104 450.86 536.025M452.791 535.395C452.947 535.33 453.102 535.261 453.256 535.189L453.81 534.93M456.027 533.892L457.136 533.373M459.353 532.336L460.462 531.817M462.679 530.779L463.787 530.26M466.005 529.223L467.113 528.704M469.33 527.666L470.439 527.147M472.656 526.11L473.765 525.591M475.982 524.553L477.09 524.034M479.308 522.997L480.416 522.478M482.633 521.44L483.742 520.921M485.959 519.884L487.068 519.365M489.285 518.327L490.393 517.808M492.611 516.771L493.719 516.252M495.936 515.214L497.045 514.695M499.262 513.658L500.371 513.139M502.588 512.101L503.696 511.582M505.914 510.545L507.022 510.026M509.239 508.988L510.348 508.469M512.565 507.432L513.674 506.913M515.891 505.875L516.999 505.356M519.217 504.319L519.771 504.059C519.98 503.962 520.192 503.876 520.407 503.803M523.112 503.511C523.567 503.563 524.015 503.664 524.448 503.813M526.764 505.242C526.926 505.4 527.081 505.569 527.227 505.747L527.626 506.233M529.221 508.174L530.018 509.144M531.613 511.085L532.411 512.056M534.006 513.997L534.803 514.967M536.398 516.908L537.196 517.879M538.791 519.82L539.588 520.79M541.183 522.731L541.981 523.702M543.575 525.643L544.373 526.613M545.968 528.554L546.765 529.525M548.36 531.466L549.158 532.436M550.753 534.377L551.55 535.348M553.145 537.289L553.943 538.259M555.538 540.2L556.335 541.171M557.93 543.112L558.727 544.082M560.322 546.023L561.12 546.994M562.715 548.935L563.512 549.905M565.107 551.846L565.506 552.332C565.628 552.48 565.754 552.626 565.882 552.768M567.574 554.327C567.88 554.56 568.196 554.779 568.521 554.983M570.575 556.018C570.932 556.159 571.296 556.283 571.666 556.39M573.925 556.824C574.116 556.842 574.307 556.857 574.5 556.866L575.125 556.898M577.626 557.026L578.876 557.09M581.377 557.218L582.627 557.282M585.128 557.41L586.379 557.473M588.879 557.601L590.13 557.665M592.631 557.793L593.881 557.857M596.382 557.985L597.632 558.049M600.133 558.176L601.383 558.24M603.884 558.368L605.135 558.432M607.636 558.56L608.886 558.624M611.387 558.751L612.637 558.815M615.138 558.943L616.388 559.007M618.889 559.135L620.14 559.199M622.641 559.327L623.891 559.39M626.392 559.518L627.642 559.582M630.143 559.71L631.393 559.774M633.894 559.902L634.519 559.934C634.696 559.943 634.873 559.948 635.05 559.949M637.163 559.787C637.513 559.73 637.859 559.658 638.202 559.572M640.205 558.881C640.528 558.738 640.846 558.581 641.156 558.41M642.92 557.236C643.058 557.126 643.194 557.013 643.328 556.896L643.808 556.479M645.729 554.811L646.689 553.977M648.61 552.309L649.57 551.475M651.491 549.807L652.451 548.973M654.371 547.306L655.332 546.472M657.252 544.804L658.213 543.97M660.133 542.302L661.093 541.468M663.014 539.8L663.974 538.966M665.895 537.298L666.855 536.464M668.776 534.796L669.736 533.962M671.657 532.294L672.617 531.46M674.537 529.792L675.018 529.375C675.182 529.232 675.35 529.094 675.521 528.96M677.727 527.582C678.119 527.391 678.519 527.222 678.926 527.073M681.451 526.443C681.88 526.383 682.313 526.344 682.748 526.329M685.344 526.509C685.557 526.546 685.77 526.589 685.983 526.638L686.579 526.775M688.966 527.324L690.159 527.598M692.545 528.147L693.738 528.421M696.125 528.97L697.318 529.244M699.704 529.793L700.898 530.067M703.284 530.616L704.477 530.89M706.864 531.439L708.057 531.713M710.443 532.262L711.636 532.536M714.023 533.084L715.216 533.359M717.602 533.907L718.796 534.182M721.182 534.73L722.375 535.005M724.761 535.553L725.955 535.828M728.341 536.376L729.534 536.651M731.921 537.199L732.517 537.336C732.71 537.38 732.902 537.42 733.094 537.455M735.439 537.654C735.834 537.65 736.226 537.627 736.615 537.586M738.921 537.119C739.297 537.005 739.668 536.873 740.031 536.725M742.114 535.632C742.443 535.418 742.762 535.188 743.07 534.943M744.766 533.312C745.02 533.016 745.262 532.706 745.49 532.383M746.659 530.341C746.74 530.163 746.817 529.982 746.89 529.799L747.132 529.191M748.099 526.76L748.583 525.545M749.551 523.114L750.035 521.899M751.002 519.468L751.486 518.252M752.454 515.822L752.938 514.606M753.905 512.175L754.389 510.96M755.357 508.529L755.841 507.314M756.808 504.883L757.292 503.667M758.26 501.236L758.744 500.021M759.711 497.59L759.953 496.982C760.026 496.798 760.104 496.617 760.185 496.437M761.363 494.387C761.591 494.064 761.835 493.753 762.092 493.455M763.799 491.818C764.108 491.573 764.429 491.343 764.761 491.129M766.859 490.038C767.224 489.89 767.596 489.759 767.976 489.646M770.296 489.19C770.492 489.17 770.689 489.155 770.886 489.145L771.491 489.114M773.908 488.988L775.117 488.925M777.535 488.8L778.744 488.737M781.161 488.611L782.37 488.548M784.788 488.423L785.996 488.36M788.414 488.234L789.623 488.172M792.04 488.046L793.249 487.983M795.667 487.858L796.876 487.795M799.293 487.669L800.502 487.606M802.92 487.481L804.128 487.418M806.546 487.292L807.755 487.229M810.172 487.104L811.381 487.041M813.799 486.915L815.008 486.853M817.425 486.727L818.634 486.664M821.051 486.539L822.26 486.476M824.678 486.35L825.887 486.287M828.304 486.162L828.909 486.13C829.075 486.122 829.24 486.11 829.406 486.095M831.367 485.754C831.528 485.713 831.688 485.668 831.847 485.62L832.45 485.439M834.859 484.716L836.064 484.354M838.473 483.63L839.678 483.268M842.087 482.545L843.292 482.183M845.701 481.459L846.906 481.097M849.315 480.374L850.52 480.012M852.929 479.288L854.133 478.926M856.543 478.203L857.747 477.841M860.157 477.117L861.361 476.755M863.771 476.032L864.975 475.67M867.385 474.946L868.589 474.584M870.999 473.861L872.203 473.499M874.612 472.775L875.817 472.413M878.226 471.69L879.431 471.328M881.84 470.604L883.045 470.242M885.454 469.519L886.659 469.157M889.068 468.433L890.273 468.071M892.682 467.347L893.887 466.986";
const WIDE_FILL_D =
  "M333.415 530.586L303 539.442V601.812H829.095V493.071L793.368 496.427C791.471 496.605 789.641 497.215 788.018 498.211L759.086 515.952C754.976 518.471 749.782 518.396 745.748 515.757L718.925 498.213C713.979 494.978 707.794 494.272 702.246 496.31L677.45 505.418C673.398 506.907 668.854 505.427 666.455 501.839L648.741 475.339C645.484 470.467 638.599 469.758 634.419 473.865L623.125 484.959C617.888 490.103 610.65 492.678 603.341 491.996L572.162 489.087C568.037 488.702 563.991 490.392 561.365 493.596L533.472 527.625C530.897 530.765 526.955 532.455 522.905 532.153L476.807 528.715C471.003 528.283 465.231 529.894 460.491 533.271L446.015 543.582C438.958 548.609 430.712 551.71 422.09 552.579L395.56 555.253C393.389 555.472 391.256 555.975 389.215 556.749L376.414 561.607C371.009 563.659 364.903 561.724 361.666 556.935L347.226 535.572C344.194 531.087 338.613 529.072 333.415 530.586Z";

// Where the day names sit under the wide chart, in % from the left: on
// tablet, and on desktop (where the card is wider)
const wideLabelLeft = (index: number, count: number) =>
  7.1 + (index * 85.6) / Math.max(count - 1, 1);
const wideLabelLeftXl = (index: number, count: number) =>
  7.6 + (index * 90.8) / Math.max(count - 1, 1);

/* ------------------------------ Hover effects ----------------------------- */
// Records tab: a thin vertical line follows the pointer, with a dot on the
// solid line and the number beside it. Success Rate and Errors tabs: a small
// white card with the day name and its number. Both are drawn from the same
// hover state below.

interface TipState {
  index: number; // which day name is closest to the pointer
  x: number; // pointer position inside the chart (px)
  y: number;
  w: number; // size of the chart area (px)
  h: number;
  dotY: number | null; // where the solid line is under the pointer (px), if it is
  text: string; // the number shown beside the line (Records tab)
  show: boolean; // false once the pointer has left (everything fades out)
}

// Finds how high the solid line is at a given left-to-right position, by
// walking along the path. Gives null where the line does not reach.
const lineYAt = (path: SVGPathElement, targetX: number): number | null => {
  const total = path.getTotalLength();
  const first = path.getPointAtLength(0);
  const last = path.getPointAtLength(total);
  if (targetX < first.x || targetX > last.x) return null;

  let low = 0;
  let high = total;
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    if (path.getPointAtLength(mid).x < targetX) low = mid;
    else high = mid;
  }
  return path.getPointAtLength((low + high) / 2).y;
};

const TIP_OFFSET = 14; // gap between the pointer and the card (px)
const TIP_FLIP = 150; // closer than this to the right edge: card goes left
const TIP_HEIGHT = 74; // rough height of the card, to keep it inside the chart

const ChartTip = ({
  tip,
  title,
  label,
  value,
}: {
  tip: TipState;
  title: string;
  label: string;
  value: string;
}) => {
  const flip = tip.x > tip.w - TIP_FLIP;
  const top = Math.max(0, Math.min(tip.y + TIP_OFFSET, tip.h - TIP_HEIGHT));

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute z-10 rounded-xl border border-[#E7F0F8] bg-white px-4 py-3 shadow-[0_8px_24px_#040C4214] transition-opacity duration-150 ${
        tip.show ? "opacity-100" : "opacity-0"
      }`}
      style={{
        left: flip ? tip.x - TIP_OFFSET : tip.x + TIP_OFFSET,
        top,
        transform: flip ? "translateX(-100%)" : undefined,
      }}
    >
      <p className="text-[14px] font-medium leading-5 text-[#121212]">
        {title}
      </p>
      <p className="mt-2 flex items-center gap-1 whitespace-nowrap text-[12px] font-normal leading-4 text-[#52647A]">
        {label}
        <span className="text-[14px] font-medium leading-5 text-[#121212]">
          {value}
        </span>
      </p>
    </div>
  );
};

const CROSS_FLIP = 80; // closer than this to the right edge: number goes left

// The Records tab hover: a thin line from the top to the bottom of the chart,
// a small blue-ringed dot on the solid line, and the number beside the line
const ChartCross = ({ tip }: { tip: TipState }) => {
  const flip = tip.x > tip.w - CROSS_FLIP;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-150 ${
        tip.show ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* The vertical line */}
      <span
        className="absolute top-0 bottom-0 w-px bg-[#121212]"
        style={{ left: tip.x }}
      />

      {/* The dot sits on the solid line */}
      {tip.dotY !== null && (
        <span
          className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-[#1890FF] bg-white"
          style={{ left: tip.x, top: tip.dotY }}
        />
      )}

      {/* The number, near the top of the line */}
      {tip.dotY !== null && tip.text && (
        <span
          className="absolute top-1 text-[12px] font-medium leading-4 whitespace-nowrap text-[#121212]"
          style={{
            left: flip ? tip.x - 10 : tip.x + 10,
            transform: flip ? "translateX(-100%)" : undefined,
          }}
        >
          {tip.text}
        </span>
      )}
    </div>
  );
};

/* ---------------------------- Data Distribution ---------------------------- */

// The bars (values in thousands). Sample numbers: your backend sends the real ones.
const bars = [
  { label: "User Data", value: 88, color: "#121212" },
  { label: "Analytics", value: 82, color: "#1890FF" },
  { label: "System Logs", value: 88, color: "#52647A" },
  { label: "API Calls", value: 82, color: "#0050B3" },
];

const BAR_LABELS = [90, 80, 70, 60]; // the numbers on the left (in K)
const BAR_MAX = 101; // top of the chart area
const BAR_MIN = 55; // bottom of the chart area

// Tablet and desktop: the numbers sit 61px apart (the first 65px from the top),
// the grid lines 48px apart, and a bar is 201px tall at 88K, 161px at 82K
const BAR_LABEL_TOPS = [65, 126, 187, 247];
const BAR_GRID_TOPS = [47, 95, 143, 191, 239];
const BAR_GRID_LEFTS = [10.2, 23.4, 36.7, 49.9, 63.2, 76.4, 89.7];
const barHeight = (value: number) => 201 + (value - 88) * 6.67;

// Where a value sits from the top of the chart area, in %
const barTop = (value: number) =>
  ((BAR_MAX - value) / (BAR_MAX - BAR_MIN)) * 100;

/* --------------------- What changes with each tab ---------------------- */
// The tab you pick (Records, Success Rate, Errors) restyles the whole page:
// the colour of the lines, the colour of the bars and the Status ring.

const themes: Record<
  string,
  {
    line: string; // the solid line
    dash: string; // the dashed line
    bars: string[]; // the outline of each bar (phones)
    barsWide: string[]; // the outline of each bar (tablet and desktop)
    dashWide: string; // the dashed line (tablet and desktop)
    status:
      | {
          kind: "split";
          segments: { label: string; value: number; color: string }[];
        }
      | { kind: "single"; percent: number; color: string };
  }
> = {
  records: {
    line: "#121212",
    dash: "#121212",
    bars: ["#121212", "#1890FF", "#52647A", "#0050B3"],
    barsWide: ["#1890FF", "#1890FF", "#1890FF", "#1890FF"],
    dashWide: "#A0BCE8",
    status: {
      kind: "split",
      segments: [
        { label: "Processed", value: 50, color: "#1F6E3D" },
        { label: "Failed", value: 25, color: "#D9534F" },
        { label: "Processing", value: 25, color: "#F1F4F8" },
      ],
    },
  },
  success: {
    line: "#1F6E3D",
    dash: "#1F6E3D",
    bars: ["#1890FF", "#1890FF", "#1890FF", "#1890FF"],
    barsWide: ["#1890FF", "#1890FF", "#1890FF", "#1890FF"],
    dashWide: "#7FB394",
    status: { kind: "single", percent: 93, color: "#1F6E3D" },
  },
  errors: {
    line: "#FF4D4F",
    dash: "#FF4D4F",
    bars: ["#0050B3", "#1890FF", "#0050B3", "#1890FF"],
    barsWide: ["#0050B3", "#1890FF", "#0050B3", "#1890FF"],
    dashWide: "#FF9C9D",
    status: { kind: "single", percent: 93, color: "#D9534F" },
  },
};

// The "AI- Generated Insights" card. Sample text: your backend sends the real one.
// `strong` is the part shown in bolder text on tablet and desktop.
const insights: {
  id: number;
  icon: IconType;
  color: string;
  strong: string;
  rest: string;
}[] = [
  {
    id: 1,
    icon: FiTrendingUp,
    color: "#1F6E3D",
    strong: "Processing volume increased by 18%",
    rest: " compared to the previous period.",
  },
  {
    id: 2,
    icon: FiPieChart,
    color: "#1890FF",
    strong: "Most activity came from the User Data category",
    rest: " with 42% of total operations.",
  },
  {
    id: 3,
    icon: FiAlertCircle,
    color: "#D9534F",
    strong: "Error rate remained below 0.1% this week,",
    rest: " maintaining excellent reliability.",
  },
];

/* ------------------------------ Status ring ------------------------------ */

const RING_R = 52;
const RING_C = 2 * Math.PI * RING_R; // length of the full ring
const RING_GAP = 0.006; // small gap between arcs (share of the ring)

// A ring made of coloured arcs, going clockwise from the top. `centerText`
// is shown in the middle. `data-ring` lets the page animate it in.
const Ring = ({
  segments,
  centerText,
  className,
  startAngle = 0,
}: {
  segments: { value: number; color: string }[];
  centerText?: string;
  className: string;
  startAngle?: number; // degrees clockwise from the top where the ring starts
}) => {
  const total = segments.reduce((sum, item) => sum + item.value, 0);
  const gap = segments.length > 1 ? RING_GAP : 0;
  let start = gap / 2;

  return (
    <div data-ring className={`relative shrink-0 ${className}`}>
      <svg
        viewBox="0 0 120 120"
        className="size-full"
        style={{ transform: `rotate(${-90 + startAngle}deg)` }}
        aria-hidden="true"
      >
        {segments.map((item, index) => {
          const share = item.value / total;
          const length = Math.max(share - gap, 0) * RING_C;
          const offset = start * RING_C;
          start += share;

          return (
            <circle
              key={index}
              cx="60"
              cy="60"
              r={RING_R}
              fill="none"
              stroke={item.color}
              strokeWidth="9"
              strokeDasharray={`${length} ${RING_C}`}
              strokeDashoffset={-offset}
              className="transition-[stroke,stroke-dasharray] duration-500"
            />
          );
        })}
      </svg>

      {centerText && (
        <span className="absolute inset-0 flex items-center justify-center text-[28px] font-normal leading-none text-[#121212]">
          {centerText}
        </span>
      )}
    </div>
  );
};

/* ------------------------------ 93% gauge ------------------------------- */
// The ring on the Success Rate and Errors tabs, drawn like the design: a thin
// ring of three coloured parts with tiny gaps between them, and a light grey
// part from the left side over the top. Angles are in degrees, clockwise from
// the top of the ring.

const GAUGE_R = 57;
const GAUGE_C = 2 * Math.PI * GAUGE_R; // length of the full ring

const gaugeColored: [number, number][] = [
  [25, 89],
  [91, 199],
  [201, 276],
];
const gaugeLight: [number, number][] = [
  [277, 360],
  [0, 23],
];

const GaugeArc = ({
  from,
  to,
  color,
}: {
  from: number;
  to: number;
  color: string;
}) => (
  <circle
    cx="60"
    cy="60"
    r={GAUGE_R}
    fill="none"
    stroke={color}
    strokeWidth="6"
    strokeDasharray={`${((to - from) / 360) * GAUGE_C} ${GAUGE_C}`}
    strokeDashoffset={-(from / 360) * GAUGE_C}
    className="transition-[stroke] duration-500"
  />
);

const Gauge = ({
  color,
  centerText,
  className,
}: {
  color: string;
  centerText: string;
  className: string;
}) => (
  <div data-ring className={`relative shrink-0 ${className}`}>
    <svg
      viewBox="0 0 120 120"
      className="size-full -rotate-90"
      aria-hidden="true"
    >
      {gaugeLight.map(([from, to]) => (
        <GaugeArc key={from} from={from} to={to} color="#EEF2F7" />
      ))}
      {gaugeColored.map(([from, to]) => (
        <GaugeArc key={from} from={from} to={to} color={color} />
      ))}
    </svg>

    <span className="absolute inset-0 flex items-center justify-center text-[28px] font-medium leading-none text-[#121212]">
      {centerText}
    </span>
  </div>
);

/* -------------------------- Recent Data Activity -------------------------- */
// Sample rows. They come from your backend once it is connected.

const activityColumns = [
  "User",
  "Timestamps",
  "Event/Action",
  "Type",
  "Status",
  "Duration",
];

// The column widths (px). On phones the table is this wide and you swipe
// sideways to reach the rest. From tablet up the columns share the card.
const activityGrid =
  "grid-cols-[200px_210px_170px_150px_156px_138px] md:grid-cols-[254fr_206fr_181fr_172fr_144fr_146fr]";

// 6 rows on phones, 10 from tablet up
const activityRows = Array.from({ length: 10 }, (_, id) => ({
  id,
  user: "Maria Johnson",
  timestamp: "12 Oct 2025- 9:05 AM",
  event: "Processing Completed",
  type: "User Data",
  status: "Processed",
  duration: "0.2s",
}));

// The sidebar (from 1024px up) and the footer come from the layouts around
// this page. The top bar is rendered here.
export const Analytics = () => {
  const [selected, setSelected] = useRefreshState("analytics-selected", 0); // the time range
  const [open, setOpen] = useState(false); // is the range list open
  const [activeMetric, setActiveMetric] = useRefreshState(
    "analytics-activeMetric",
    "records",
  );
  const [page, setPage] = useRefreshState("analytics-page", 1); // current page of Recent Data Activity
  const [tip, setTip] = useState<TipState | null>(null); // the hover state
  const menuRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // The solid line of each chart, used to find where the dot sits on hover
  const phoneLineRef = useRef<SVGPathElement>(null);
  const wideLineRef = useRef<SVGPathElement>(null);

  // Decided once, when the page first renders: true only if the numbers have
  // never counted up before. It never changes afterwards, so the count-up
  // can't restart on later renders.
  const [countUpNow] = useState(() => !hasSeenCount());

  // True until the first time the lines / ring have played, so the first play
  // waits for the page to arrive and later plays (range or tab changes) start
  // straight away
  const firstLines = useRef(true);
  const firstRing = useRef(true);

  const range = ranges[selected];
  const metric = metrics.find((item) => item.id === activeMetric) ?? metrics[0];
  const theme = themes[metric.id];
  // The chart is as wide as its day names need (phones scroll sideways)
  const width = LABEL_START * 2 + LABEL_GAP * (range.xLabels.length - 1);
  const currentPoints = toPoints(current);
  const previousPoints = toPoints(previous);

  // Records: line, dot and number. Success Rate and Errors: the white card.
  const isRecords = metric.id === "records";
  const tipLabel = metric.id === "errors" ? "Error Rate" : "Success Rate";
  const tipValue = (index: number) => {
    const value = range.values[index].toFixed(1);
    return metric.id === "errors" ? `-${value}%` : `${value}%`;
  };

  // Works out what is under the pointer: the closest day name (for the card),
  // and where the solid line is with its number (for the Records line + dot)
  const moveTip = (e: ReactPointerEvent<HTMLDivElement>, wide: boolean) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;

    const x = Math.min(Math.max(e.clientX - rect.left, 0), rect.width);
    const y = e.clientY - rect.top;
    const percent = (x / rect.width) * 100;
    const count = range.xLabels.length;
    const isXl = window.matchMedia("(min-width: 1280px)").matches;

    // Where each day name sits under this chart, in % from the left
    let index = 0;
    let best = Infinity;
    for (let i = 0; i < count; i++) {
      const at = wide
        ? isXl
          ? wideLabelLeftXl(i, count)
          : wideLabelLeft(i, count)
        : ((LABEL_START + LABEL_GAP * i) / width) * 100;
      const distance = Math.abs(percent - at);
      if (distance < best) {
        best = distance;
        index = i;
      }
    }

    // Records only: find the solid line right under the pointer
    let dotY: number | null = null;
    let text = "";
    if (isRecords) {
      const box = wide ? WIDE_BOX : { x: 0, y: 0, w: 100, h: 100 };
      const path = wide ? wideLineRef.current : phoneLineRef.current;
      const svgX = box.x + (x / rect.width) * box.w;
      const svgY = path ? lineYAt(path, svgX) : null;

      if (svgY !== null) {
        const linePercent = ((svgY - box.y) / box.h) * 100; // from the top, in %
        dotY = (linePercent / 100) * rect.height;

        if (wide) {
          // The numbers on the left run from 90K (13.4%) down to 60K (91.4%)
          const thousands =
            90 -
            ((linePercent - WIDE_Y_LABELS[0][1]) /
              (WIDE_Y_LABELS[3][1] - WIDE_Y_LABELS[0][1])) *
              30;
          text = Math.round(thousands * 1000).toLocaleString("en-US");
        } else {
          // On phones the numbers on the left are percentages
          text = `${Math.round(Y_MAX - (linePercent / 100) * (Y_MAX - Y_MIN))}%`;
        }
      }
    }

    setTip({
      index,
      x,
      y,
      w: rect.width,
      h: rect.height,
      dotY,
      text,
      show: true,
    });
  };

  const hideTip = () =>
    setTip((prev) => (prev ? { ...prev, show: false } : prev));

  // Remember that the numbers have now counted up, so they never do it again
  useEffect(() => {
    markCountSeen();
  }, []);

  // Tapping outside the list, or pressing Escape, closes it
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Page open: the top bar drops in, then the heading, cards and sections
  // rise into place one after another. After that the AI insights and the
  // table rows slide in, and the bars grow up from the baseline.
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-open]", {
        autoAlpha: 0,
        y: (_: number, el: HTMLElement) =>
          el.dataset.open === "top" ? -18 : 22,
        scale: (_: number, el: HTMLElement) => (el.dataset.open ? 1 : 0.98),
        duration: 0.7,
        ease: "power3.out",
        stagger: 0.05,
        clearProps: "transform,opacity,visibility",
      });

      // Bars grow from the bottom, one after another
      gsap.from("[data-bar]", {
        scaleY: 0,
        transformOrigin: "50% 100%",
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.1,
        delay: 0.7,
        clearProps: "transform,transformOrigin",
      });

      // AI insights slide in from the left
      gsap.from("[data-insight]", {
        autoAlpha: 0,
        x: -16,
        duration: 0.5,
        ease: "power2.out",
        stagger: 0.12,
        delay: 0.9,
        clearProps: "transform,opacity,visibility",
      });

      // Table rows rise in
      gsap.from("[data-row]", {
        autoAlpha: 0,
        y: 12,
        duration: 0.4,
        ease: "power2.out",
        stagger: 0.04,
        delay: 1,
        clearProps: "transform,opacity,visibility",
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  // The lines are drawn from left to right on page open, and again each time
  // the time range changes. (Picking a tab only changes their colour.)
  useEffect(() => {
    if (prefersReducedMotion()) return;

    const delay = firstLines.current ? 0.5 : 0;
    firstLines.current = false;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-draw]",
        { clipPath: "inset(-10% 100% -10% 0%)" },
        {
          clipPath: "inset(-10% -1% -10% 0%)",
          duration: 1.4,
          delay,
          ease: "power2.inOut",
          clearProps: "clipPath",
        },
      );
    }, rootRef);

    return () => ctx.revert();
  }, [selected]);

  // The Status ring (Records) or the 93% gauge (Success Rate and Errors)
  // pops in on page open, and again each time a tab swaps it
  useEffect(() => {
    if (prefersReducedMotion()) return;

    const delay = firstRing.current ? 0.6 : 0;
    firstRing.current = false;

    const ctx = gsap.context(() => {
      gsap.from("[data-ring]", {
        autoAlpha: 0,
        scale: 0.8,
        duration: 0.8,
        delay,
        ease: "power3.out",
        clearProps: "transform,opacity,visibility",
      });
    }, rootRef);

    return () => ctx.revert();
  }, [theme.status.kind]);

  const handleExport = () => {
    // TODO: download the analytics report once your data is connected
  };

  return (
    <div ref={rootRef} className="min-w-0 flex-1">
      {/* The phone and small tablet top bar. From 1024px the bar below takes over. */}
      <div data-open="top" className="lg:hidden">
        <NavBar />
      </div>

      {/* The desktop top bar (1024px and up). It keeps its own look (sidebar
          button, title and subtitle), but the bell on the right is now the
          real <NotificationBell />, so clicking it opens the Alerts screen. */}
      <header
        data-open="top"
        className="hidden h-14 w-full items-center justify-between gap-4 border-b border-[#E7F0F8] bg-white px-4 lg:flex"
      >
        <div className="flex min-w-0 items-center gap-4">
          {/* On tablet and desktop this shows or hides the sidebar */}
          <SidebarToggle />

          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-[#E7F0F8]" />

          <div className="flex min-w-0 flex-col">
            <h4 className="truncate text-[14px] font-medium leading-5 text-[#171A1C]">
              Analytics
            </h4>
            <p className="truncate text-[12px] font-normal leading-4 text-[#73818C]">
              Monitor performance metrics, trends, and insights in real time.
            </p>
          </div>
        </div>

        <NotificationBell />
      </header>

      {/* pb-24 on phones: just enough room for the fixed footer (about 82px tall) */}
      <main className="px-6 pt-6 pb-8 md:pb-10 lg:pt-7">
        {/* Heading. On tablet and desktop the controls move to the right. */}
        <div data-open className="md:flex md:items-center md:justify-between">
          <h4 className="text-[20px] font-medium text-[#121212] md:text-[24px] md:leading-8">
            My Analytics
          </h4>

          <div className="mt-4 flex items-center gap-3 md:mt-0">
            {/* Time range dropdown */}
            <div ref={menuRef} className="relative w-fit">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((prev) => !prev)}
                className="flex h-8 cursor-pointer items-center gap-3 rounded-lg border border-[#E7F0F8] bg-white px-3 text-[14px] font-normal text-[#121212]"
              >
                {range.label}
                <GoChevronDown
                  aria-hidden="true"
                  className={`size-3.5 transition-transform duration-200 ${
                    open ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* The list slides down and fades in, and slides back up when closed */}
              <ul
                role="listbox"
                aria-label="Time range"
                className={`absolute top-full left-0 z-20 mt-1.5 w-40 origin-top rounded-xl border border-[#E7F0F8] bg-white p-1.5 shadow-[0_8px_24px_#040C4214] transition-[opacity,transform,visibility] duration-200 ease-out ${
                  open
                    ? "visible translate-y-0 opacity-100"
                    : "pointer-events-none invisible -translate-y-2 opacity-0"
                }`}
              >
                {ranges.map((item, index) => (
                  <li
                    key={item.label}
                    role="option"
                    aria-selected={index === selected}
                    onClick={() => {
                      setSelected(index);
                      setTip(null);
                      setOpen(false);
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-[14px] hover:bg-[#F1F4F8] ${
                      index === selected ? "text-[#1890FF]" : "text-[#121212]"
                    }`}
                  >
                    {item.label}
                    {index === selected && (
                      <GoCheck aria-hidden="true" className="size-4" />
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={handleExport}
              className="flex h-8 cursor-pointer items-center gap-2.5 rounded-lg border border-[#E7F0F8] bg-white px-3 text-[14px] font-normal text-[#121212] hover:bg-[#F8FAFC]"
            >
              Export
              <LuDownload aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* The 5 cards: stacked on phones, 2 per row on small tablets, 3 on
            tablets and 5 in a row on desktop */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:mt-5 md:grid-cols-3 xl:grid-cols-5">
          {stats.map((stat) => (
            <div
              key={stat.id}
              data-open
              className="h-26 w-full rounded-2xl border border-[#E7F0F8] bg-white p-3"
            >
              <div className="flex items-start justify-between">
                <h2 className="text-[14px] font-normal text-[#52647A]">
                  {stat.title}
                </h2>

                <img src={stat.icon} alt="" className="h-5.75 w-5.75" />
              </div>

              <p className="mt-2 text-[20px] font-medium text-[#121212]">
                <CountUp
                  animate={countUpNow}
                  to={stat.to}
                  format={stat.format}
                  delay={0.35}
                />
              </p>

              <div className="flex gap-1">
                <p className="text-[12px] font-normal text-[#73818C]">
                  up 0% this month
                </p>
                <img src={trend} alt="" />
              </div>
            </div>
          ))}
        </div>

        {/* From tablet up, Performance Trends, Data Distribution and Status
            Distribution share one big card */}
        <div
          data-open
          className="md:mt-4 md:rounded-2xl md:border md:border-[#E7F0F8] md:bg-white md:p-6"
        >
          {/* Performance Trends: the heading is outside the card on phones and
            inside it from tablet up */}
          <h4 className="mt-6 text-[14px] font-medium text-[#121212] md:hidden">
            Performance Trends
          </h4>

          <section className="mt-5 rounded-2xl border border-[#E7F0F8] bg-white p-4 md:mt-0 md:rounded-none md:border-x-0 md:border-t-0 md:bg-transparent md:p-0 md:pb-6">
            {/* Title on the left and the tabs on the right (tablet and desktop) */}
            <div className="md:flex md:items-center md:justify-between">
              <h4 className="hidden text-[14px] font-medium text-[#121212] md:block">
                Performance Trends
              </h4>

              {/* Tabs: they scroll sideways on very narrow screens instead of wrapping */}
              <div
                role="tablist"
                aria-label="Metric"
                className="flex items-center gap-1 overflow-x-auto md:gap-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {metrics.map((item) => {
                  const isActive = item.id === activeMetric;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setActiveMetric(item.id);
                        setTip(null);
                      }}
                      className={`flex h-8 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg px-3 text-[14px] font-normal md:border ${
                        isActive
                          ? "bg-[#F1F4F8] text-[#121212] md:border-[#E7F0F8] md:bg-[#F8FAFC]"
                          : "text-[#52647A] hover:bg-[#F8FAFC] md:border-transparent"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chart: the numbers stay fixed on the left. On phones the lines run
              past the card's right edge and can be swiped sideways; from
              tablet width up everything fits. */}
            <div className="mt-20 flex md:hidden">
              {/* Numbers on the left */}
              <div className="relative h-[240px] w-10 shrink-0">
                {Y_LABELS.map((value) => (
                  <span
                    key={value}
                    className="absolute left-0 -translate-y-1/2 text-[14px] font-normal leading-5 text-[#73818C]"
                    style={{
                      top: `${((Y_MAX - value) / (Y_MAX - Y_MIN)) * 100}%`,
                    }}
                  >
                    {value}%
                  </span>
                ))}
              </div>

              {/* -mr-4 lets the lines run right to the card's edge on phones */}
              <div className="-mr-4 min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] md:mr-0 [&::-webkit-scrollbar]:hidden">
                <div className="w-full md:min-w-0!" style={{ minWidth: width }}>
                  {/* Lines: no shadow or fill under them. Moving over this area
                      shows the hover effect for the tab you are on. */}
                  <div
                    className="relative h-[240px]"
                    onPointerMove={(e) => moveTip(e, false)}
                    onPointerDown={(e) => moveTip(e, false)}
                    onPointerLeave={hideTip}
                  >
                    <svg
                      data-draw
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="absolute inset-0 h-full w-full overflow-visible"
                      role="img"
                      aria-label={`${metric.label} chart`}
                    >
                      {/* Fine dotted line */}
                      <path
                        d={smoothPath(previousPoints)}
                        fill="none"
                        stroke={theme.dash}
                        strokeWidth="1"
                        strokeDasharray="2 2"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                        className="transition-[stroke] duration-300"
                      />

                      {/* Thin solid line */}
                      <path
                        ref={phoneLineRef}
                        d={smoothPath(currentPoints)}
                        fill="none"
                        stroke={theme.line}
                        strokeWidth="1.3"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                        className="transition-[stroke] duration-300"
                      />
                    </svg>

                    {tip &&
                      (isRecords ? (
                        <ChartCross tip={tip} />
                      ) : (
                        <ChartTip
                          tip={tip}
                          title={range.fullLabels[tip.index]}
                          label={tipLabel}
                          value={tipValue(tip.index)}
                        />
                      ))}
                  </div>

                  {/* Day names under the lines */}
                  <div className="relative mt-2 h-5">
                    {range.xLabels.map((label, index) => (
                      <span
                        key={label}
                        className="absolute -translate-x-1/2 whitespace-nowrap text-[14px] font-normal leading-5 text-[#73818C]"
                        style={{
                          left: `${((LABEL_START + LABEL_GAP * index) / width) * 100}%`,
                        }}
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Tablet and desktop chart: the curves from your design, stretched to
              the card. The numbers are on the left, the day names underneath. */}
            <div className="mt-4 hidden md:flex">
              <div className="relative h-[146px] w-10 shrink-0 xl:h-[234px]">
                {WIDE_Y_LABELS.map(([label, top]) => (
                  <span
                    key={label}
                    className="absolute left-0 -translate-y-1/2 text-[14px] font-normal leading-5 text-[#73818C]"
                    style={{ top: `${top}%` }}
                  >
                    {label}
                  </span>
                ))}
              </div>

              <div className="min-w-0 flex-1">
                {/* Moving over the chart shows the hover effect for the tab you
                    are on: line + dot + number on Records, the card otherwise */}
                <div
                  className="relative h-[146px] w-full xl:h-[234px]"
                  onPointerMove={(e) => moveTip(e, true)}
                  onPointerDown={(e) => moveTip(e, true)}
                  onPointerLeave={hideTip}
                >
                  <svg
                    data-draw
                    viewBox={WIDE_VIEWBOX}
                    preserveAspectRatio="none"
                    className="block h-full w-full"
                    role="img"
                    aria-label={`${metric.label} chart`}
                  >
                    <defs>
                      {/* Soft shadow under the solid line, strongest in the middle */}
                      <radialGradient
                        id="analyticsWideFill"
                        cx="0"
                        cy="0"
                        r="1"
                        gradientUnits="userSpaceOnUse"
                        gradientTransform="translate(566.047 490.912) rotate(90) scale(92.9741 263.047)"
                      >
                        <stop stopColor={theme.line} stopOpacity="0.1" />
                        <stop
                          offset="1"
                          stopColor={theme.line}
                          stopOpacity="0"
                        />
                      </radialGradient>
                    </defs>

                    <path d={WIDE_FILL_D} fill="url(#analyticsWideFill)" />

                    {/* Dashed line (the dashes are part of the path) */}
                    <path
                      d={WIDE_DASH_D}
                      fill="none"
                      stroke={theme.dashWide}
                      strokeWidth="1"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      className="transition-[stroke] duration-300"
                    />

                    {/* Solid line */}
                    <path
                      ref={wideLineRef}
                      d={WIDE_DARK_D}
                      fill="none"
                      stroke={theme.line}
                      strokeWidth="1"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      className="transition-[stroke] duration-300"
                    />
                  </svg>

                  {tip &&
                    (isRecords ? (
                      <ChartCross tip={tip} />
                    ) : (
                      <ChartTip
                        tip={tip}
                        title={range.fullLabels[tip.index]}
                        label={tipLabel}
                        value={tipValue(tip.index)}
                      />
                    ))}
                </div>

                <div className="relative h-5">
                  {range.xLabels.map((label, index) => (
                    <span
                      key={label}
                      className="absolute left-(--l) -translate-x-1/2 text-[14px] font-normal leading-5 whitespace-nowrap text-[#73818C] xl:left-(--lx)"
                      style={
                        {
                          "--l": `${wideLabelLeft(index, range.xLabels.length)}%`,
                          "--lx": `${wideLabelLeftXl(index, range.xLabels.length)}%`,
                        } as CSSProperties
                      }
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Desktop: Data Distribution on the left, Status Distribution on the right */}
          <div className="xl:grid xl:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
            <div className="min-w-0 md:border-b md:border-[#E7F0F8] md:pb-6 xl:border-b-0 xl:pb-0 xl:pr-8">
              <h2 className="font-medium text-[14px] text-[#121212] mt-4 md:mt-14">
                Data Distribution
              </h2>

              <section className="mt-5 rounded-2xl border border-[#E7F0F8] bg-white p-4 md:mt-6 md:rounded-none md:border-0 md:bg-transparent md:p-0">
                {/* Chart: the numbers stay fixed on the left. On phones the bars run
              past the card's right edge and can be swiped sideways; from
              tablet width up everything fits. */}
                <div className="flex md:max-w-[688px]">
                  {/* Numbers on the left */}
                  <div className="relative h-[274px] w-10 shrink-0 md:h-[279px]">
                    {BAR_LABELS.map((value, index) => (
                      <span
                        key={value}
                        className="absolute top-(--t) left-0 -translate-y-1/2 text-[14px] font-normal leading-5 text-[#73818C] md:top-(--mt)"
                        style={
                          {
                            "--t": `${barTop(value)}%`,
                            "--mt": `${BAR_LABEL_TOPS[index]}px`,
                          } as CSSProperties
                        }
                      >
                        {value}K
                      </span>
                    ))}
                  </div>

                  {/* -mr-4 lets the bars run right to the card's edge on phones */}
                  <div className="-mr-4 min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] md:mr-0 [&::-webkit-scrollbar]:hidden">
                    <div className="w-full min-w-[600px] md:min-w-0">
                      {/* Grid lines and bars */}
                      <div className="relative h-[274px] border-b border-l border-[#EEF2F7] bg-[linear-gradient(to_right,#EEF2F7_1px,transparent_1px)] bg-[length:25%_100%] md:h-[279px] md:overflow-hidden md:rounded-xl md:border md:border-[#E7F0F8] md:bg-none">
                        {BAR_LABELS.map((value) => (
                          <span
                            key={value}
                            aria-hidden="true"
                            className="absolute inset-x-0 border-t border-[#EEF2F7] md:hidden"
                            style={{ top: `${barTop(value)}%` }}
                          />
                        ))}

                        {/* Tablet and desktop grid: 5 lines across, 7 lines down */}
                        {BAR_GRID_TOPS.map((top) => (
                          <span
                            key={top}
                            aria-hidden="true"
                            className="absolute inset-x-0 hidden border-t border-[#E7F0F8] md:block"
                            style={{ top }}
                          />
                        ))}
                        {BAR_GRID_LEFTS.map((left) => (
                          <span
                            key={left}
                            aria-hidden="true"
                            className="absolute inset-y-0 hidden border-l border-[#E7F0F8] md:block"
                            style={{ left: `${left}%` }}
                          />
                        ))}

                        <div className="absolute inset-0 flex items-end gap-10 pl-13 md:gap-[40.5px] md:pr-9 md:pb-1 md:pl-14">
                          {bars.map((bar, barIndex) => (
                            <div
                              key={bar.label}
                              className="relative h-full w-25.5 shrink-0 md:w-auto md:max-w-27 md:min-w-0 md:flex-1"
                            >
                              <div
                                data-bar
                                role="img"
                                aria-label={`${bar.label}: ${bar.value}K`}
                                className="absolute inset-x-0 top-(--t) bottom-0 rounded-t-sm border border-b-0 border-(--bc) bg-[#F8FAFC] transition-colors duration-300 md:top-auto md:h-(--mh) md:rounded-t-md md:border-(--mc)"
                                style={
                                  {
                                    "--t": `${barTop(bar.value)}%`,
                                    "--bc": theme.bars[barIndex] ?? bar.color,
                                    "--mc":
                                      theme.barsWide[barIndex] ?? bar.color,
                                    "--mh": `${barHeight(bar.value)}px`,
                                  } as CSSProperties
                                }
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Names under the bars */}
                      <div className="mt-2 flex gap-10 pl-13 md:mt-3.5 md:gap-[40.5px] md:pr-9 md:pl-14">
                        {bars.map((bar) => (
                          <p
                            key={bar.label}
                            className="w-25.5 shrink-0 text-center text-[14px] font-normal leading-5 text-[#73818C] md:w-auto md:max-w-27 md:min-w-0 md:flex-1"
                          >
                            {bar.label}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* Records: "Status Distribution". Success Rate and Errors: "Tags" */}
            <div className="min-w-0 xl:border-l xl:border-[#E7F0F8] xl:pl-11">
              <h2 className="mt-4 text-[14px] font-medium text-[#121212] md:mt-16 md:pl-4 xl:mt-22 xl:pl-0">
                {theme.status.kind === "split" ? "Status Distribution" : "Tags"}
              </h2>

              {/* The ring follows the tab: three coloured parts with a list beside
            it on Records, one big percentage on Success Rate and Errors */}
              <section className="mt-4 w-full rounded-2xl border border-[#E7F0F8] bg-white px-4 py-6 md:mt-[77px] md:rounded-none md:border-0 md:bg-transparent md:p-0 md:pb-16 xl:pb-0">
                {theme.status.kind === "split" ? (
                  <div className="flex items-center justify-center gap-6">
                    {/* Drawn clockwise from the top as Failed, Processed, Processing
                  (the list beside it keeps Processed, Failed, Processing) */}
                    <Ring
                      className="size-[152px]"
                      segments={[
                        theme.status.segments[1],
                        theme.status.segments[0],
                        theme.status.segments[2],
                      ]}
                      centerText={String(theme.status.segments[0].value)}
                    />

                    <ul className="flex flex-col gap-3">
                      {theme.status.segments.map((item) => (
                        <li
                          key={item.label}
                          className="flex items-center gap-1"
                        >
                          <span
                            aria-hidden="true"
                            className="size-2 shrink-0 rounded-xs"
                            style={{ backgroundColor: item.color }}
                          />
                          <p className="text-[14px] font-normal text-[#73818C]">
                            {item.label}{" "}
                            <span className="ml-1 text-[14px] font-medium text-[#121212]">
                              {item.value}
                            </span>
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="flex justify-center">
                    <Gauge
                      className="size-[132px]"
                      color={theme.status.color}
                      centerText={`${theme.status.percent}%`}
                    />
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>

        {/* AI- Generated Insights */}
        <section
          data-open
          className="mt-4 w-full rounded-2xl border border-[#E7F0F8] bg-white p-4 md:p-6"
        >
          <div className="flex items-center gap-2 md:gap-3.5">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-[#1890FF] text-white md:size-7.5">
              <LuSparkles size={12} aria-hidden="true" />
            </span>
            <h2 className="text-[14px] font-medium text-[#121212] md:text-[16px]">
              AI- Generated Insights
            </h2>
          </div>

          <ul className="mt-6 flex flex-col gap-5 md:mt-3 md:gap-0">
            {insights.map((item) => (
              <li
                key={item.id}
                data-insight
                className="flex items-start gap-3 md:items-center md:gap-4 md:border-b md:border-[#E7F0F8] md:py-5 md:pl-1.5"
              >
                <span
                  className="flex size-5 shrink-0 items-center justify-center"
                  style={{ color: item.color }}
                >
                  <item.icon size={16} aria-hidden="true" />
                </span>
                <p className="text-[12px] font-normal leading-5 text-[#121212] md:text-[14px]">
                  <span className="md:font-medium">{item.strong}</span>
                  {item.rest}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <h4
          data-open
          className="mt-6 text-[14px] font-medium text-[#121212] md:hidden"
        >
          Recent Data Activity
        </h4>

        <section
          data-open
          className="mt-4 w-full rounded-3xl bg-white p-3 md:rounded-2xl md:border md:border-[#E7F0F8] md:p-6"
        >
          {/* Title on the left and search on the right (tablet and desktop) */}
          <div className="md:flex md:items-center md:justify-between">
            <h4 className="hidden text-[14px] font-medium text-[#121212] md:block">
              Recent Data Activity
            </h4>

            {/* Search */}
            <div className="relative md:w-[277px]">
              <IoIosSearch
                aria-hidden="true"
                className="absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-[#73818C] md:left-2.5 md:size-4"
              />

              <input
                type="text"
                placeholder="Search"
                aria-label="Search"
                className="block h-10 w-full rounded-xl border border-[#E7F0F8] bg-white pr-3 pl-10 text-[14px] font-normal text-[#121212] outline-none placeholder:text-[#73818C] focus:border-[#1890FF] md:h-8 md:rounded-lg md:pl-9"
              />
            </div>
          </div>

          {/* The table scrolls sideways on phones: swipe left to reach Type,
              Status and Duration */}
          <div className="mt-4 overflow-x-auto md:mt-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="min-w-[1024px] md:min-w-[1103px]">
              <div className={`grid bg-[#F8FAFC] ${activityGrid}`}>
                {activityColumns.map((column) => (
                  <div
                    key={column}
                    className="flex items-center justify-between py-3 pr-4 pl-6 md:pl-3"
                  >
                    <p className="text-[14px] font-normal whitespace-nowrap text-[#171A1C]">
                      {column}
                    </p>
                    <LuArrowUpDown aria-hidden="true" className="size-4" />
                  </div>
                ))}
              </div>

              <div className="pt-4">
                {activityRows.map((row) => (
                  <div
                    key={row.id}
                    data-row
                    // The line under each row stops a little short of the right
                    // edge, like the design
                    className={`relative items-center hover:bg-[#F8FAFC] ${row.id >= 6 ? "hidden md:grid" : "grid"} after:absolute after:right-9 after:bottom-0 after:left-0 after:border-b after:border-[#E7F0F8] md:after:right-11 md:after:left-4 ${activityGrid}`}
                  >
                    <p className="py-4 pr-4 pl-6 text-[14px] font-normal whitespace-nowrap text-[#121212] md:py-5 md:pl-7">
                      {row.user}
                    </p>
                    <p className="py-4 pr-4 pl-6 text-[14px] font-normal whitespace-nowrap text-[#121212] md:py-5 md:pl-3">
                      {row.timestamp}
                    </p>
                    <p className="py-4 pr-4 pl-6 text-[14px] font-normal whitespace-nowrap text-[#121212] md:py-5 md:pl-3">
                      {row.event}
                    </p>
                    <p className="py-4 pr-4 pl-6 text-[14px] font-normal whitespace-nowrap text-[#121212] md:py-5 md:pl-3">
                      {row.type}
                    </p>
                    <div className="py-3.5 pr-4 pl-6 md:pl-3">
                      <span className="inline-block rounded-full bg-[#E9F7EE] px-3 py-0.5 text-[12px] font-normal leading-5 text-[#237A3B]">
                        {row.status}
                      </span>
                    </div>
                    <p className="py-4 pr-4 pl-6 text-[14px] font-normal text-[#121212] md:py-5 md:pl-3">
                      {row.duration}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Pagination: the page numbers are sample numbers. "10/page" shows
            from tablet up. */}
        <div
          data-open
          className="mt-4 flex items-center justify-between gap-3 md:mt-6"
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
            className="flex w-full items-center justify-between gap-2 md:w-auto md:justify-end md:gap-3"
          >
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 cursor-pointer rounded-lg border border-[#E7F0F8] bg-[#F8FAFC] px-3 text-[14px] font-normal text-[#121212] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="md:hidden">Prev</span>
              <span className="hidden md:inline">Previous</span>
            </button>

            {[1, 2, 3, 4, "…", 10].map((item) =>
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
                  className={`h-8 min-w-8 cursor-pointer rounded-lg border border-[#E7F0F8] bg-[#F8FAFC] px-2 text-[14px] font-normal text-[#121212] ${
                    item === 4 ? "hidden md:block" : ""
                  }`}
                >
                  {item}
                </button>
              ),
            )}

            <button
              type="button"
              disabled={page === 10}
              onClick={() => setPage((p) => Math.min(10, p + 1))}
              className="h-8 cursor-pointer rounded-lg border border-[#E7F0F8] bg-[#F8FAFC] px-3 text-[14px] font-normal text-[#121212] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </nav>
        </div>
      </main>
    </div>
  );
};

// Exported both ways, so `import Analytics from "./app/Analytics"` and
// `import { Analytics } from "./app/Analytics"` both work
export default Analytics;
