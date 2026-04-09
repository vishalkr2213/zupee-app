import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import LanguageSelection from './components/LanguageSelection'
import StoryFeed from './components/StoryFeed'
import RecordingFlow from './components/RecordingFlow'
import TailwindTest from './components/TailwindTest'
import { LanguageProvider } from './contexts/LanguageContext'

function App() {
  return (
    <LanguageProvider>
      <Router>
        <div className="min-h-screen bg-katha-sand">
          <Routes>
            <Route path="/" element={<LanguageSelection />} />
            <Route path="/feed" element={<StoryFeed />} />
            <Route path="/record" element={<RecordingFlow />} />
            <Route path="/test" element={<TailwindTest />} />
          </Routes>
        </div>
      </Router>
    </LanguageProvider>
  )
}

export default App
