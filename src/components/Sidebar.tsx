import { useLocation } from "react-router-dom";
import { AppleStyleDock } from "./ui/apple-style-dock";

const Sidebar = () => {
  // Keep the useLocation for potential future use
  const location = useLocation();

  // Since we're moving the navigation to the top, we can make this component minimal
  // or even remove it entirely if it's not needed elsewhere in the layout
  return null;
};

export default Sidebar;
