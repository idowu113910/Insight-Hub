import { Outlet } from "react-router-dom";
import Footer from "../parts/Footer";

// Wraps the app pages (Sign In, Sign Up, Dashboard, Data Management, Analytics,
// Performance, Settings) and shows the footer under each of them. Each page
// renders its own <NavBar />.
const AppLayout = () => {
  return (
    <>
      <Outlet />
      <Footer />
    </>
  );
};

export default AppLayout;
