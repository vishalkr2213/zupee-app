import React, { createContext, useContext, useState, useEffect } from 'react'

const LanguageContext = createContext()

export const languages = [
  { code: 'hi', name: 'Hindi', nativeName: ' Hindi' },
  { code: 'bn', name: 'Bengali', nativeName: 'Bengali' },
  { code: 'ta', name: 'Tamil', nativeName: 'Tamil' },
  { code: 'te', name: 'Telugu', nativeName: 'Telugu' },
  { code: 'mr', name: 'Marathi', nativeName: 'Marathi' },
  { code: 'gu', name: 'Gujarati', nativeName: 'Gujarati' },
  { code: 'kn', name: 'Kannada', nativeName: 'Kannada' },
  { code: 'ml', name: 'Malayalam', nativeName: 'Malayalam' },
]

export const LanguageProvider = ({ children }) => {
  const [selectedLanguage, setSelectedLanguage] = useState(null)
  const [isOnboarding, setIsOnboarding] = useState(true)

  useEffect(() => {
    const savedLanguage = localStorage.getItem('katha-language')
    if (savedLanguage) {
      setSelectedLanguage(savedLanguage)
      setIsOnboarding(false)
    }
  }, [])

  const selectLanguage = (languageCode) => {
    setSelectedLanguage(languageCode)
    localStorage.setItem('katha-language', languageCode)
    setIsOnboarding(false)
  }

  const currentLanguage = languages.find(lang => lang.code === selectedLanguage)

  return (
    <LanguageContext.Provider value={{
      selectedLanguage,
      currentLanguage,
      languages,
      isOnboarding,
      selectLanguage
    }}>
      {children}
    </LanguageContext.Provider>
  )
}

export const useLanguage = () => {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
