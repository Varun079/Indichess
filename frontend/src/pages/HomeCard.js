import { useNavigate } from "react-router-dom";
import React, { useState, useEffect } from 'react';
import LoginCard from '../components/LoginCard';
import SignupCard from '../components/SignUpCard';

function HomeCard() {
  const [showSignup, setShowSignup] = useState(false); // Track if we need to show SignupCard
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      navigate("/home");
    }
  }, [navigate]);

  const handleToggleSignup = () => {
    setShowSignup(prev => !prev); // Toggle between login and signup
  };

  return (
    <div className="home-card">
      {showSignup ? (
        <SignupCard handleToggleSignup={handleToggleSignup} />
      ) : (
        <LoginCard handleToggleSignup={handleToggleSignup} />
      )}
    </div>
  );
}

export default HomeCard;
