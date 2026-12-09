import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./App.css";
import RootLayout from "./layout/RoorLayout";
import AppLayout from "./layout/AppLayout";
import DashboardLayout from "./layout/DashboardLayout";
import Home from "./pages/Home";
import Features from "./pages/Features";
import Pricing from "./pages/Pricing";
import ContactUs from "./pages/ContactUs";
import SignIn from "./app/SignIn";
import SignUp from "./app/SignUp";
import MainHome from "./app/MainHome";
import Data from "./app/Data";
import Analytics from "./app/Analytics";
import Performance from "./app/Performance";
import Settings from "./app/Settings";
import More from "./app/More";
import Notification from "./app/Notification";
import Integration from "./app/Integration";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Main site: navbar on top, the footer from components/ at the bottom */}
        <Route element={<RootLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/features" element={<Features />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/contact" element={<ContactUs />} />
        </Route>

        {/* App pages: the footer from parts/ on phones, no navbar */}
        <Route element={<AppLayout />}>
          <Route path="/login" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />

          {/* The signed-in pages: the sidebar on desktop links all of them */}
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<MainHome />} />
            <Route path="/data" element={<Data />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/more" element={<More />} />
            <Route path="/performance" element={<Performance />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/notification" element={<Notification />} />
            <Route path="/integration" element={<Integration />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
