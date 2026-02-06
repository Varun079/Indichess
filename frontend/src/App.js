import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import PrivateRoute from './components/PrivateRoute';
import LoginCard from './components/LoginCard';
import SignupCard from "./components/SignUpCard";
import HomeCard from "./pages/HomeCard";
import HomePage from "./pages/Home";
import './App.css';
import Game from "./pages/Game";
import MatchesPage from "./pages/MatchesPage";
import Settings from "./pages/Settings";
import NewGame from "./components/game-page-components/NewGame";
import { ThemeProvider } from "./context/ThemeContext";
import Layout from "./components/Layout";


function App() {
  return (
    <ThemeProvider>
      <Router>
        <Routes>
          <Route path="/" element={<HomeCard />} />
          <Route path="/login" element={<LoginCard />} />
          <Route path="/signup" element={<SignupCard />} />

          {/* I need to check SideNav.js first to see dependencies. */}
          <Route
            path="/home"
            element={
              <PrivateRoute>
                <Layout>
                  <HomePage />
                </Layout>
              </PrivateRoute>
            }
          />
          <Route
            path="/game"
            element={
              <PrivateRoute>
                <Layout>
                  <Game />
                </Layout>
              </PrivateRoute>
            }
          />
          <Route
            path="/play"
            element={
              <PrivateRoute>
                <Layout>
                  <NewGame />
                </Layout>
              </PrivateRoute>
            }
          />
          <Route
            path="/matches"
            element={
              <PrivateRoute>
                <Layout>
                  <MatchesPage />
                </Layout>
              </PrivateRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <PrivateRoute>
                <Layout>
                  <Settings />
                </Layout>
              </PrivateRoute>
            }
          />
        </Routes >
      </Router >
    </ThemeProvider>
  );
}

export default App;
