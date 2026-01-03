import React, { useState, useCallback } from 'react';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import UserProfile from './components/UserProfile';
import ImageEditor from './components/ImageEditor';
import { AnimatePresence } from 'framer-motion';

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [page, setPage] = useState<'dashboard' | 'profile' | 'editor'>('dashboard');

  const handleLogin = useCallback(() => {
    setIsLoggedIn(true);
    setPage('dashboard');
  }, []);

  const handleLogout = useCallback(() => {
    setIsLoggedIn(false);
  }, []);

  const renderContent = () => {
    if (!isLoggedIn) {
      return <Login key="login" onLogin={handleLogin} />;
    }
    
    switch(page) {
      case 'dashboard':
        return <Dashboard key="dashboard" onLogout={handleLogout} onNavigateToProfile={() => setPage('profile')} onNavigateToEditor={() => setPage('editor')} />;
      case 'profile':
        return <UserProfile key="profile" onNavigateToDashboard={() => setPage('dashboard')} />;
      case 'editor':
        return <ImageEditor key="editor" onNavigateToDashboard={() => setPage('dashboard')} />;
      default:
        return <Dashboard key="dashboard" onLogout={handleLogout} onNavigateToProfile={() => setPage('profile')} onNavigateToEditor={() => setPage('editor')} />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-slate-800 text-white font-sans">
       <AnimatePresence mode="wait">
        {renderContent()}
      </AnimatePresence>
    </div>
  );
};

export default App;