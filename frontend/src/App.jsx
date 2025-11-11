import { Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './contexts/ThemeContext'
import Navbar from './components/Navbar'
import Landing from './pages/Landing'
import Downloads from './pages/Downloads'
import Player from './pages/Player'
import Settings from './pages/Settings'

function App() {
  return (
    <ThemeProvider>
      <div className="min-h-screen bg-(--background)">
        <Navbar />
        <div className="pt-16">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/downloads" element={<Downloads />} />
            <Route path="/player/:id" element={<Player />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </div>
      </div>
    </ThemeProvider>
  )
}

export default App
