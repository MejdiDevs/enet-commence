import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import AIChatBot from './components/Chat/AIChatBot';
import Quiz from './components/Quiz/Quiz';
import GeneralInfo from './components/GeneralInfo/GeneralInfo';
import GlobalLoader from './components/Loader/GlobalLoader';
import { useAssetLoader } from './hooks/useAssetLoader';

import "./App.css";

const PRELOAD_ASSETS = [
  '/bg.png',
  '/building.png',
  '/blobs/blob1.png',
  '/blobs/blob2.png',
  '/blobs/blob3.png',
  '/3rd.png',
  '/logo.png',
  '/logo_sb.png',
  '/logo_steps.png',
  '/logo_steps_2.png',
  '/glass/folder.png',
  '/glass/pin.png',
  '/glass/pointer.png',
  '/glass/job_seeker.png',
  '/glass/rocket.png',
  '/glass/robot.png',
  '/glass/calendar.png',
  '/glass/cube.png',
  '/glass/glass4.png',
  '/glass/globe.png',
  '/glass/prism.png',
  '/glass/shape_2.png',
  '/glass/side_1.png',
  '/glass/trophy.png',
  '/mass.png',
  '/crest_sb.png',
  '/general/campus.webp',
  '/general/mall-of-sfax.webp',
  '/general/technopole.webp',
  '/general/location-map.webp',
  '/general/cafe.webp',
  'https://i.ibb.co/rKYLSr4k/IMG-6408-24.png',
  'https://i.ibb.co/5W2MXLDw/directeur.png',
  'https://www.leconomistemaghrebin.com/wp-content/uploads/2023/10/IMG-20231024-WA0007-1.jpg',
  'https://i.ibb.co/n8LNWNp1/unnamed.jpg',
  'https://i.ibb.co/DgDRBr1m/Gemini-Generated-Image-ggqy05ggqy05ggqy-1-1.png',
  'https://i.ibb.co/TqdSDtG5/Gemini-Generated-Image-kx5he0kx5he0kx5h.png'
];

function GlobalFooter() {
  const location = useLocation();
  if (location.pathname === '/') return null;
  
  return (
    <footer className="app-footer">
      <p className="app-footer-text">
        Made By <a href="https://www.Mejdi.Ch" target="_blank" rel="noopener noreferrer" className="app-footer-link color-blue">Mejdi Chennoufi</a>, member of the <a href="https://enetcom.ieee.tn/" target="_blank" rel="noopener noreferrer" className="app-footer-link color-orange">IEEE ENET'Com Student Branch</a>
      </p>
    </footer>
  );
}

function App() {
  const { progress, isLoading } = useAssetLoader(PRELOAD_ASSETS);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <Router>
      <AnimatePresence>
        {isLoading && <GlobalLoader key="global-loader" progress={progress} />}
      </AnimatePresence>

      {!isLoading && (
        <motion.div
          className="app-container"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          {/* Floating Glass Assets (App Background) */}
          <div className="floating-glass-container">
            <img src="/blobs/blob1.png" alt="" className="floating-glass blob-1" />
            <img src="/blobs/blob2.png" alt="" className="floating-glass blob-2" />
            <img src="/blobs/blob3.png" alt="" className="floating-glass blob-3" />
            <img src="/3rd.png" alt="" className="floating-glass blob-4" />
          </div>

          {/* Simple Navigation */}
          <nav className="navbar">
            <div className="navbar-container">
              <div className="navbar-content">
                <div className="navbar-left">
                  <Link to="/" className="navbar-logo-link">
                    <img src="/logo.png" alt="ENET'Commence" className="navbar-logo" />
                  </Link>
                  <a href="https://enetcom.ieee.tn/" target="_blank" rel="noopener noreferrer" className="navbar-sb-logo-container navbar-left-logos">
                    <img src="/logo_sb.png" alt="IEEE ENET'Com SB" className="navbar-sb-logo" />
                    <img src="/logo_steps_2.png" alt="STEPS" className="navbar-sb-logo navbar-steps-logo" style={{ marginLeft: '0.75rem', height: '1.75rem' }} />
                  </a>
                </div>
                <div className="navbar-center">
                  <div className="navbar-links-pill">
                    <NavLink to="/" end className={({ isActive }) => `navbar-pill-link ${isActive ? 'active' : ''}`}>
                      General Info
                    </NavLink>
                    <NavLink to="/quiz" className={({ isActive }) => `navbar-pill-link ${isActive ? 'active' : ''}`}>
                      Quiz
                    </NavLink>
                    <NavLink to="/chat" className={({ isActive }) => `navbar-pill-link ${isActive ? 'active' : ''}`}>
                      Agent Chat
                    </NavLink>
                  </div>
                </div>
                <div className="navbar-right">
                  <a href="https://enetcom.ieee.tn/" target="_blank" rel="noopener noreferrer" className="navbar-sb-logo-container navbar-right-logos">
                    <img src="/logo_sb.png" alt="IEEE ENET'Com SB" className="navbar-sb-logo" />
                    <img src="/logo_steps_2.png" alt="STEPS" className="navbar-sb-logo navbar-steps-logo" style={{ marginLeft: '1rem', height: '2rem' }} />
                  </a>
                </div>
                <button
                  className={`navbar-hamburger ${mobileMenuOpen ? 'is-open' : ''}`}
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  aria-label="Toggle menu"
                >
                  <span />
                  <span />
                  <span />
                </button>
              </div>
            </div>
          </nav>

          {/* Mobile menu overlay */}
          {mobileMenuOpen && <div className="mobile-menu-backdrop" onClick={() => setMobileMenuOpen(false)} />}
          <div className={`mobile-menu ${mobileMenuOpen ? 'is-open' : ''}`}>
            <div className="mobile-menu-header">
              <img src="/logo_steps.png" alt="STEPS" className="mobile-menu-steps-logo" />
            </div>
            <NavLink to="/" end className={({ isActive }) => `mobile-menu-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenuOpen(false)}>
              General Info
            </NavLink>
            <NavLink to="/quiz" className={({ isActive }) => `mobile-menu-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenuOpen(false)}>
              Quiz
            </NavLink>
            <NavLink to="/chat" className={({ isActive }) => `mobile-menu-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenuOpen(false)}>
              Agent Chat
            </NavLink>
          </div>

          {/* Main Content Area */}
          <main className="main-content">
            <Routes>
              <Route path="/" element={<GeneralInfo />} />
              <Route path="/quiz" element={<Quiz />} />
              <Route path="/chat" element={
                <div className="chat-route-container">
                  <AIChatBot />
                </div>
              } />
            </Routes>
          </main>

          {/* Credits Footer */}
          <GlobalFooter />
        </motion.div>
      )}
    </Router>
  );
}

export default App;
