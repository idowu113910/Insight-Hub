// RootLayout.jsx
import { Outlet } from "react-router-dom";
import Navbar from "../components/NavBar";
import Footer from "../components/Footer"; // change this path to where your Footer file is

export default function RootLayout() {
  return (
    // min-h-dvh + flex-col, with flex-1 on <main>, keeps the footer at the
    // bottom of the screen even on short pages
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet /> {/* the current page renders here */}
      </main>
      <Footer />
    </div>
  );
}
