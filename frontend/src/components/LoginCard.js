import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function LoginCard({ handleToggleSignup }) {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      navigate("/home");
    }
  }, [navigate]);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Send login request to backend

      const response = await axios.post("http://localhost:9090/api/auth/login", {
        username,
        password
      }, {
        withCredentials: true
      });

      // If login is successful, redirect to home
      if (response) {

        console.log(response);
        localStorage.setItem("user", JSON.stringify(response.data.username));
        localStorage.setItem("token", response.data.token); // Save the token!
        localStorage.setItem("streak", response.data.streak);
        navigate("/home");
      }
      else {
        console.log("Not Auth");
      }
    } catch (err) {
      console.error("Login Error:", err);
      let errorMessage = "Login failed";
      if (!err.response) {
        errorMessage = "Network error: Unable to connect to backend. Is it running?";
      } else if (err.response.data) {
        if (typeof err.response.data === 'string') {
          errorMessage = err.response.data;
        } else if (err.response.data.message) {
          errorMessage = err.response.data.message;
        } else if (err.response.data.error) {
          errorMessage = err.response.data.error;
        }
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-card">
      <h2>Login</h2>

      <form onSubmit={handleLogin}>
        <div className="input-group">
          <label htmlFor="username">Username</label>
          <input
            type="text"
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter your username"
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />
        </div>

        {error && <p className="error-message">{error}</p>}

        <button type="submit" className="simple-auth-btn" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>

      <div className="oauth-buttons">
        <a href="http://localhost:9090/oauth2/authorization/google">
          <button className="btn-google">Login with Google</button>
        </a>
        <a href="http://localhost:9090/oauth2/authorization/github">
          <button className="btn-github">Login with GitHub</button>
        </a>
      </div>

      <div className="signup-link">
        Not an existing user?
        <button className="simple-auth-btn" onClick={handleToggleSignup}>Sign up here</button>
      </div>
    </div>
  );
}

export default LoginCard;
