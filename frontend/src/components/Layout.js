import React from 'react';
import { useTheme } from '../context/ThemeContext';
import SideNav from '../components/SideNav';
import '../component-styles/Layout.css';

const Layout = ({ children }) => {
    const { theme } = useTheme();

    return (
        <div className={`app-layout ${theme}`} data-theme={theme}>
            <SideNav />
            <div className="main-content">
                {children}
            </div>
        </div>
    );
};

export default Layout;
