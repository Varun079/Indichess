import React from 'react';
import { useNavigate } from "react-router-dom";
import { FaChessPawn, FaSun, FaMoon, FaCog, FaBars, FaPlay, FaPuzzlePiece, FaGraduationCap, FaNewspaper } from 'react-icons/fa';
import { useTheme } from '../context/ThemeContext';

const SideNav = () => {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("streak");
    localStorage.removeItem("token"); // Fix: Clear token!
    navigate("/");
  };

  const isLight = theme === 'light';

  return (
    <div className={`h-screen w-20 md:w-56 flex flex-col transition-all duration-300 z-50 
      ${isLight ? 'bg-white border-gray-300 text-gray-900 border-r' : 'bg-chess-darker border-chess-panel text-gray-400 border-r'}`}>

      {/* Top Section */}
      <div>
        <div className="h-16 flex items-center px-4 md:px-6 mb-4">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/home")}>
            <FaChessPawn className="text-3xl text-chess-green" />
            <span className={`text-xl font-bold hidden md:block ${isLight ? 'text-gray-800' : 'text-white'}`}>Chess</span>
          </div>
        </div>

        <nav className="flex flex-col gap-1 px-2">
          <NavItem icon={<FaPlay />} label="Play" active={true} onClick={() => navigate("/home")} isLight={isLight} />
        </nav>
      </div>

      {/* Bottom Section - Now stacks with a gap */}
      <div className="flex flex-col gap-1 px-2 pb-4 mt-4 border-t border-gray-700/50 pt-4">
        <NavItem
          icon={isLight ? <FaMoon /> : <FaSun />}
          label={isLight ? "Dark UI" : "Light UI"}
          onClick={toggleTheme}
          isLight={isLight}
        />
        <NavItem icon={<FaCog />} label="Settings" onClick={() => navigate("/settings")} isLight={isLight} />
        <NavItem icon={<FaBars />} label="Log Out" onClick={handleLogout} isLight={isLight} />
      </div>
    </div>
  );
};

// Helper Component for Navigation Items
const NavItem = ({ icon, label, onClick, active, isLight }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-4 px-4 py-3 rounded-md transition-colors duration-200 group
      ${active
        ? 'bg-chess-green text-white shadow-md'
        : (isLight ? 'hover:bg-gray-200 hover:text-gray-900' : 'hover:bg-chess-panel hover:text-white')
      }
    `}
  >
    <span className={`text-xl ${active ? 'text-white' : (isLight ? 'text-gray-600 group-hover:text-gray-900' : 'group-hover:text-white')}`}>
      {icon}
    </span>
    <span className="font-semibold hidden md:block">{label}</span>
  </button>
);

export default SideNav;
