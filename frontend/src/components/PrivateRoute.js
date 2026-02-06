import React from 'react';
import { Navigate } from 'react-router-dom';

const PrivateRoute = ({ children }) => {
    // Check if user is logged in
    // This assumes you set "user" or "JWT" in localStorage upon login
    const isAuthenticated = localStorage.getItem("user") !== null;

    if (!isAuthenticated) {
        // If not authenticated, redirect to login page
        return <Navigate to="/" replace />;
    }

    return children;
};

export default PrivateRoute;
