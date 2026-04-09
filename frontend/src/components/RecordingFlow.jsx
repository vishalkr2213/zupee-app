import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mic, Square, Play, Pause, ArrowRight, ArrowLeft, Sparkles, Users, Share2, Volume2 } from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'

const RecordingFlow = () => {
  const { selectedLanguage } = useLanguage()
  const [currentStep, setCurrentStep] = useState(1)
  const [isRecording, setIsRecording] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [audioURL, setAudioURL] = useState('')
  const [transcription, setTranscription] = useState('')
  const [aiSuggestions, setAiSuggestions] = useState({})
  const [selectedSuggestion, setSelectedSuggestion] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const [error, setError] = useState('')
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])
  const timerRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaRecorderRef.current = new MediaRecorder(stream)
      audioChunksRef.current = []

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data)
      }

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' })
        const url = URL.createObjectURL(audioBlob)
        setAudioURL(url)
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorderRef.current.start()
      setIsRecording(true)
      setIsPaused(false)
      
      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1)
      }, 1000)
    } catch (error) {
      console.error('Error accessing microphone:', error)
      alert('Please allow microphone access to record your story')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      setIsPaused(false)
      
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }

  const pauseRecording = () => {
    if (mediaRecorderRef.current && isRecording && !isPaused) {
      mediaRecorderRef.current.pause()
      setIsPaused(true)
      
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }

  const resumeRecording = () => {
    if (mediaRecorderRef.current && isRecording && isPaused) {
      mediaRecorderRef.current.resume()
      setIsPaused(false)
      
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1)
      }, 1000)
    }
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const moveToNextStep = () => {
    if (currentStep < 5) {
      setCurrentStep(currentStep + 1)
    }
  }

  const moveToPreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const processAudioWithAI = async () => {
    setIsProcessing(true)
    setError('')
    
    try {
      console.log('Starting audio processing...')
      console.log('Selected language:', selectedLanguage)
      
      // Step 1: Transcribe audio
      const formData = new FormData()
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' })
      formData.append('file', audioBlob, 'recording.wav')
      
      console.log('Sending audio for transcription...')
      console.log('Audio blob size:', audioBlob.size)
      
      const transcriptionResponse = await fetch('http://localhost:8000/ai/transcribe', {
        method: 'POST',
        body: formData
      })
      
      if (!transcriptionResponse.ok) {
        const errorText = await transcriptionResponse.text()
        throw new Error(`Transcription failed: ${errorText}`)
      }
      
      const transcriptionData = await transcriptionResponse.json()
      console.log('Transcription received:', transcriptionData.transcription)
      setTranscription(transcriptionData.transcription)
      
      // Step 2: Get AI suggestions
      console.log('Getting AI suggestions...')
      const suggestionsResponse = await fetch('http://localhost:8000/ai/suggest-continuations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          branch_content: transcriptionData.transcription,
          language: selectedLanguage || 'en'
        })
      })
      
      if (!suggestionsResponse.ok) {
        const errorText = await suggestionsResponse.text()
        throw new Error(`AI suggestions failed: ${errorText}`)
      }
      
      const suggestionsData = await suggestionsResponse.json()
      console.log('AI suggestions received:', suggestionsData)
      setAiSuggestions(suggestionsData)
      
    } catch (error) {
      console.error('AI processing failed:', error)
      setError(error.message || 'Processing failed. Please try again.')
      // Fallback to mock data if API fails
      setTranscription('Audio processing failed. Please try again.')
      setAiSuggestions({
        dramatic: 'The story continues with an unexpected twist...',
        funny: 'Something hilarious happens next in the story...',
        suspenseful: 'A mysterious event unfolds...'
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const selectSuggestion = (style, text) => {
    setSelectedSuggestion({ style, text })
  }

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              Record Your Story
            </h2>
            <p className="text-gray-600 mb-8">
              Share your voice and let the story begin (15-60 seconds)
            </p>
            
            {/* Recording Interface */}
            <div className="max-w-md mx-auto">
              {/* Timer */}
              <div className="mb-8">
                <div className="text-4xl font-mono text-katha-teal">
                  {formatTime(recordingTime)}
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  {isRecording ? (isPaused ? 'Paused' : 'Recording...') : 'Ready to record'}
                </p>
              </div>

              {/* Recording Button */}
              <div className="flex justify-center mb-8">
                <button
                  onClick={isRecording ? (isPaused ? resumeRecording : pauseRecording) : startRecording}
                  className={`relative w-24 h-24 rounded-full transition-all duration-300 ${
                    isRecording 
                      ? isPaused 
                        ? 'bg-yellow-500 hover:bg-yellow-600 animate-pulse-slow'
                        : 'bg-red-500 hover:bg-red-600 animate-pulse'
                      : 'bg-katha-saffron hover:bg-katha-saffron/90'
                  }`}
                >
                  {isRecording ? (
                    <Square className="w-10 h-10 text-white mx-auto" />
                  ) : (
                    <Mic className="w-10 h-10 text-white mx-auto" />
                  )}
                </button>
              </div>

              {/* Audio Waveform Placeholder */}
              {isRecording && (
                <div className="mb-8">
                  <div className="h-16 bg-gray-200 rounded-lg flex items-center justify-center overflow-hidden">
                    <div className="flex space-x-1">
                      {[...Array(20)].map((_, i) => (
                        <div
                          key={i}
                          className="w-1 bg-katha-teal animate-pulse"
                          style={{ height: `${Math.random() * 100}%` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Stop Recording Button */}
              {isRecording && (
                <div className="flex justify-center">
                  <button
                    onClick={stopRecording}
                    className="bg-gray-800 text-white px-6 py-3 rounded-full hover:bg-gray-700 transition-colors"
                  >
                    Stop Recording
                  </button>
                </div>
              )}

              {/* Preview Audio */}
              {audioURL && !isRecording && (
                <div className="mt-8">
                  <audio controls className="w-full" src={audioURL} />
                  <button
                    onClick={moveToNextStep}
                    className="btn-primary mt-4"
                  >
                    Continue to AI Magic
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )

      case 2:
        return (
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              AI Magic Processing
            </h2>
            <p className="text-gray-600 mb-8">
              Our AI is transcribing and preparing story suggestions
            </p>

            <div className="max-w-md mx-auto">
              {/* Processing Animation */}
              <div className="mb-8">
                <div className="relative w-32 h-32 mx-auto">
                  <div className="absolute inset-0 bg-katha-saffron/20 rounded-full animate-ping" />
                  <div className="relative w-32 h-32 bg-gradient-to-br from-katha-saffron to-katha-teal rounded-full flex items-center justify-center">
                    <Sparkles className="w-16 h-16 text-white animate-pulse" />
                  </div>
                </div>
              </div>

              {/* Processing Steps */}
              <div className="space-y-4 text-left">
                <div className={`flex items-center space-x-3 ${transcription ? 'text-green-600' : 'text-gray-400'}`}>
                  <div className={`w-4 h-4 rounded-full ${transcription ? 'bg-green-500' : 'bg-gray-300'}`} />
                  <span>Transcribing audio with AI</span>
                </div>
                <div className={`flex items-center space-x-3 ${aiSuggestions.dramatic ? 'text-green-600' : 'text-gray-400'}`}>
                  <div className={`w-4 h-4 rounded-full ${aiSuggestions.dramatic ? 'bg-green-500' : 'bg-gray-300'}`} />
                  <span>Generating story continuations</span>
                </div>
                <div className={`flex items-center space-x-3 ${aiSuggestions.dramatic ? 'text-green-600' : 'text-gray-400'}`}>
                  <div className={`w-4 h-4 rounded-full ${aiSuggestions.dramatic ? 'bg-green-500' : 'bg-gray-300'}`} />
                  <span>Preparing creative suggestions</span>
                </div>
              </div>

              {/* Error Display */}
              {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              )}

              {/* Transcription Preview */}
              {transcription && (
                <div className="mt-8 p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-medium text-gray-700 mb-2">Transcription:</h3>
                  <p className="text-sm text-gray-600 italic">"{transcription}"</p>
                </div>
              )}

              {/* Continue Button */}
              {aiSuggestions.dramatic && !isProcessing && !error && (
                <button
                  onClick={moveToNextStep}
                  className="btn-primary mt-6"
                >
                  View Suggestions
                  <ArrowRight className="w-5 h-5 ml-2" />
                </button>
              )}

              {/* Retry Button */}
              {error && !isProcessing && (
                <button
                  onClick={processAudioWithAI}
                  className="btn-secondary mt-6"
                >
                  Retry Processing
                  <ArrowRight className="w-5 h-5 ml-2" />
                </button>
              )}
            </div>

            {/* Start processing when step loads */}
            {!transcription && !isProcessing && processAudioWithAI()}
          </div>
        )

      case 3:
        return (
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              Choose Your Path
            </h2>
            <p className="text-gray-600 mb-8">
              Select how you'd like the story to continue
            </p>

            <div className="max-w-2xl mx-auto">
              {/* Your Story */}
              <div className="mb-8 p-4 bg-katha-sand/50 rounded-lg">
                <p className="text-sm text-gray-600 mb-2">Your story segment:</p>
                <p className="text-gray-800 italic">"{transcription}"</p>
              </div>

              {/* AI Suggestions */}
              <div className="space-y-4">
                <div
                  onClick={() => selectSuggestion('dramatic', aiSuggestions.dramatic)}
                  className={`p-6 rounded-xl border-2 cursor-pointer transition-all ${
                    selectedSuggestion?.style === 'dramatic'
                      ? 'border-katha-saffron bg-katha-saffron/10'
                      : 'border-gray-200 hover:border-katha-teal/50 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-katha-saffron">Dramatic</span>
                    {selectedSuggestion?.style === 'dramatic' && (
                      <div className="w-6 h-6 bg-katha-saffron rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <p className="text-gray-700">{aiSuggestions.dramatic}</p>
                </div>

                <div
                  onClick={() => selectSuggestion('funny', aiSuggestions.funny)}
                  className={`p-6 rounded-xl border-2 cursor-pointer transition-all ${
                    selectedSuggestion?.style === 'funny'
                      ? 'border-katha-saffron bg-katha-saffron/10'
                      : 'border-gray-200 hover:border-katha-teal/50 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-yellow-600">Funny</span>
                    {selectedSuggestion?.style === 'funny' && (
                      <div className="w-6 h-6 bg-katha-saffron rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <p className="text-gray-700">{aiSuggestions.funny}</p>
                </div>

                <div
                  onClick={() => selectSuggestion('suspenseful', aiSuggestions.suspenseful)}
                  className={`p-6 rounded-xl border-2 cursor-pointer transition-all ${
                    selectedSuggestion?.style === 'suspenseful'
                      ? 'border-katha-saffron bg-katha-saffron/10'
                      : 'border-gray-200 hover:border-katha-teal/50 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-katha-teal">Suspenseful</span>
                    {selectedSuggestion?.style === 'suspenseful' && (
                      <div className="w-6 h-6 bg-katha-saffron rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <p className="text-gray-700">{aiSuggestions.suspenseful}</p>
                </div>
              </div>

              {/* Continue Button */}
              {selectedSuggestion && (
                <button
                  onClick={moveToNextStep}
                  className="btn-primary mt-6"
                >
                  Continue to Voting
                  <ArrowRight className="w-5 h-5 ml-2" />
                </button>
              )}
            </div>
          </div>
        )

      case 4:
        return (
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              Community Voting
            </h2>
            <p className="text-gray-600 mb-8">
              Help decide which path becomes canon
            </p>

            <div className="max-w-2xl mx-auto">
              {/* Voting Simulation */}
              <div className="bg-white rounded-xl border-2 border-katha-saffron p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-katha-saffron">
                    {selectedSuggestion?.style?.charAt(0).toUpperCase() + selectedSuggestion?.style?.slice(1)}
                  </span>
                  <div className="flex items-center space-x-2">
                    <Users className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-500">247 votes</span>
                  </div>
                </div>
                <p className="text-gray-700 mb-4">{selectedSuggestion?.text}</p>
                
                {/* Vote Progress */}
                <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
                  <div className="bg-gradient-to-r from-katha-saffron to-katha-teal h-3 rounded-full animate-pulse" style={{ width: '68%' }} />
                </div>
                
                <button className="w-full btn-primary">
                  Vote for this path
                </button>
              </div>

              {/* Other Options */}
              <div className="space-y-3">
                <div className="bg-white rounded-lg border border-gray-200 p-4 opacity-60">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">Dramatic</span>
                    <span className="text-sm text-gray-500">156 votes</span>
                  </div>
                  <p className="text-sm text-gray-600">But one fateful monsoon season...</p>
                </div>
                
                <div className="bg-white rounded-lg border border-gray-200 p-4 opacity-60">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">Funny</span>
                    <span className="text-sm text-gray-500">89 votes</span>
                  </div>
                  <p className="text-sm text-gray-600">Unfortunately, his chai was so terrible...</p>
                </div>
              </div>

              {/* Continue Button */}
              <button
                onClick={moveToNextStep}
                className="btn-primary mt-6"
              >
                Create Share Reel
                <ArrowRight className="w-5 h-5 ml-2" />
              </button>
            </div>
          </div>
        )

      case 5:
        return (
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              Your Story Reel
            </h2>
            <p className="text-gray-600 mb-8">
              Share your collaborative story with the world
            </p>

            <div className="max-w-md mx-auto">
              {/* Share Preview */}
              <div className="relative bg-gradient-to-br from-katha-saffron to-katha-teal rounded-xl p-6 text-white mb-6">
                {/* Story Content */}
                <div className="mb-4">
                  <h3 className="text-xl font-bold mb-2">The Missing Chai Wallah</h3>
                  <p className="text-sm opacity-90 mb-2">"{transcription}"</p>
                  <p className="text-sm font-medium">"{selectedSuggestion?.text}"</p>
                </div>

                {/* QR Code Placeholder */}
                <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4 flex items-center justify-center">
                  <div className="w-24 h-24 bg-white rounded-lg flex items-center justify-center">
                    <div className="w-20 h-20 bg-black rounded" />
                  </div>
                </div>

                {/* Katha Branding */}
                <div className="absolute bottom-4 right-4 text-sm font-medium opacity-75">
                  Katha.app
                </div>
              </div>

              {/* Share Options */}
              <div className="space-y-3">
                <button className="w-full btn-primary flex items-center justify-center space-x-2">
                  <Share2 className="w-5 h-5" />
                  <span>Share Story</span>
                </button>
                <button className="w-full btn-secondary flex items-center justify-center space-x-2">
                  <Volume2 className="w-5 h-5" />
                  <span>Listen to Full Story</span>
                </button>
              </div>

              {/* Complete Button */}
              <button
                onClick={() => navigate('/feed')}
                className="w-full mt-6 text-katha-teal font-medium hover:underline"
              >
                Back to Story Feed
              </button>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-katha-sand">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate('/feed')}
              className="text-gray-500 hover:text-gray-700"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            
            {/* Progress Steps */}
            <div className="flex items-center space-x-2">
              {[1, 2, 3, 4, 5].map((step) => (
                <div key={step} className="flex items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      step <= currentStep
                        ? 'bg-katha-saffron text-white'
                        : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    {step}
                  </div>
                  {step < 5 && (
                    <div
                      className={`w-8 h-1 ${
                        step < currentStep ? 'bg-katha-saffron' : 'bg-gray-200'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="w-6" /> {/* Spacer */}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {renderStep()}
      </div>

      {/* Navigation */}
      {currentStep > 1 && currentStep < 5 && (
        <div className="fixed bottom-6 left-0 right-0 flex justify-center">
          <button
            onClick={moveToPreviousStep}
            className="bg-white shadow-lg rounded-full p-3 text-gray-600 hover:text-gray-800 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
        </div>
      )}
    </div>
  )
}

export default RecordingFlow
