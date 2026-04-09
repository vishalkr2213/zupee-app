import React from 'react'
import { useLanguage, languages } from '../contexts/LanguageContext'
import { useNavigate } from 'react-router-dom'

const LanguageSelection = () => {
  const { selectLanguage } = useLanguage()
  const navigate = useNavigate()

  const handleLanguageSelect = (languageCode) => {
    selectLanguage(languageCode)
    navigate('/feed')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-katha-saffron/20 to-katha-teal/20 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-katha-teal mb-4 font-devanagari">
            Katha
          </h1>
          <p className="text-xl text-gray-600 mb-2">
            AI Collaborative Storytelling
          </p>
          <p className="text-gray-500">
            Choose your language to begin telling stories together
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {languages.map((language) => (
            <button
              key={language.code}
              onClick={() => handleLanguageSelect(language.code)}
              className="card hover:scale-105 transition-all duration-300 cursor-pointer group"
            >
              <div className="text-center">
                <div className="text-3xl mb-2 group-hover:text-katha-saffron transition-colors">
                  {language.code === 'hi' && 'Hindi'}
                  {language.code === 'bn' && 'Bengali'}
                  {language.code === 'ta' && 'Tamil'}
                  {language.code === 'te' && 'Telugu'}
                  {language.code === 'mr' && 'Marathi'}
                  {language.code === 'gu' && 'Gujarati'}
                  {language.code === 'kn' && 'Kannada'}
                  {language.code === 'ml' && 'Malayalam'}
                </div>
                <div className="text-sm font-medium text-gray-700">
                  {language.name}
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-12 text-center">
          <div className="inline-flex items-center space-x-2 text-gray-500">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm">
              Your stories will be saved in your chosen language
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LanguageSelection
