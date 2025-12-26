import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase/config';
import Reels from './pages/Home';
import Search from './pages/Search';
import Favourite from './pages/Favourite';
import Messages from './pages/Messages';
import Profile from './pages/Profile';
import CreatePost from './pages/CreatePost';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import Navigation from './components/Navigation';
import LoadingSpinner from './components/LoadingSpinner';
import InstallPrompt from './components/InstallPrompt';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <Router
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <div className="App min-h-screen bg-black text-white">
        <Routes>
          <Route 
            path="/login" 
            element={user ? <Navigate to="/" /> : <Login />} 
          />
          <Route 
            path="/signup" 
            element={user ? <Navigate to="/" /> : <SignUp />} 
          />
          <Route 
            path="/reels" 
            element={user ? <Reels user={user} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/" 
            element={user ? <Navigate to="/reels" /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/search" 
            element={user ? <Search user={user} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/favourite" 
            element={user ? <Favourite user={user} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/messages" 
            element={user ? <Messages user={user} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/profile/:userId?" 
            element={user ? <Profile user={user} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/create" 
            element={user ? <CreatePost user={user} /> : <Navigate to="/login" />} 
          />
        </Routes>
        {user && <Navigation />}
        <InstallPrompt />
      </div>
    </Router>
  );
}

export default App;
