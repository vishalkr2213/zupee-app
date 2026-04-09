import React, { useState, useEffect } from 'react'
import { Play, Heart, MessageCircle, Share2, Mic, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const mockStories = [
  {
    id: '1',
    title: 'The Missing Chai Wallah',
    coverImage: 'https://picsum.photos/seed/chai/400/300.jpg',
    audioUrl: 'https://example.com/audio1.mp3',
    contributors: 12,
    likes: 45,
    language: 'hi',
    duration: '2:30',
    excerpt: 'Every morning at 6 AM, Ramesh would set up his chai stall on the corner of Colaba Causeway...'
  },
  {
    id: '2',
    title: 'Bengal\'s Mystery',
    coverImage: 'https://picsum.photos/seed/bengal/400/300.jpg',
    audioUrl: 'https://example.com/audio2.mp3',
    contributors: 8,
    likes: 32,
    language: 'bn',
    duration: '1:45',
    excerpt: 'The monsoon rains came early this year, bringing with them secrets from the Ganges...'
  },
  {
    id: '3',
    title: 'Mumbai Dreams',
    coverImage: 'https://picsum.photos/seed/mumbai/400/300.jpg',
    audioUrl: 'https://example.com/audio3.mp3',
    contributors: 15,
    likes: 67,
    language: 'mr',
    duration: '3:15',
    excerpt: 'In the bustling streets of Mumbai, where dreams are made and broken every day...'
  },
  {
    id: '4',
    title: 'The Kerala Backwaters',
    coverImage: 'https://picsum.photos/seed/kerala/400/300.jpg',
    audioUrl: 'https://example.com/audio4.mp3',
    contributors: 6,
    likes: 28,
    language: 'ml',
    duration: '2:00',
    excerpt: 'The houseboat glided silently through the backwaters, carrying stories from generation to generation...'
  }
]

const AudioCard = ({ story, onPlay }) => {
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLiked, setIsLiked] = useState(false)
  const [shareMessage, setShareMessage] = useState('')

  const handlePlay = () => {
    setIsPlaying(!isPlaying)
    onPlay && onPlay(story)
  }

  const handleLike = () => {
    setIsLiked(!isLiked)
  }

  const handleShare = async () => {
    const shareData = {
      title: story.title,
      text: `Check out this story: "${story.excerpt}" - ${story.contributors} voices on Katha`,
      url: `${window.location.origin}/story/${story.id}`
    }

    try {
      // Try Web Share API first (mobile)
      if (navigator.share) {
        await navigator.share(shareData)
        setShareMessage('Shared successfully!')
      } else {
        // Fallback to clipboard
        await navigator.clipboard.writeText(`${shareData.title}\n${shareData.text}\n${shareData.url}`)
        setShareMessage('Link copied to clipboard!')
      }
    } catch (error) {
      console.error('Share failed:', error)
      setShareMessage('Share failed. Please try again.')
    }

    // Clear message after 3 seconds
    setTimeout(() => setShareMessage(''), 3000)
  }

  return (
    <div className="audio-card">
      {/* Cover Image */}
      <div className="relative h-48 bg-gradient-to-br from-katha-saffron/20 to-katha-teal/20">
        <img 
          src={story.coverImage} 
          alt={story.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
          <button
            onClick={handlePlay}
            className="bg-white/90 backdrop-blur-sm rounded-full p-4 hover:bg-white transition-all duration-200 hover:scale-110 shadow-lg"
          >
            <Play className={`w-8 h-8 text-katha-teal ${isPlaying ? 'hidden' : 'block'}`} />
            <div className={`w-8 h-8 text-katha-teal ${isPlaying ? 'block' : 'hidden'}`}>
              <svg className="w-full h-full" fill="currentColor" viewBox="0 0 24 24">
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
            </div>
          </button>
        </div>
        
        {/* Duration Badge */}
        <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full">
          {story.duration}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-lg text-gray-800 mb-2">{story.title}</h3>
        <p className="text-gray-600 text-sm mb-4 line-clamp-2">{story.excerpt}</p>
        
        {/* Stats */}
        <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
          <div className="flex items-center space-x-4">
            <span className="flex items-center space-x-1">
              <Mic className="w-4 h-4" />
              <span>{story.contributors} voices</span>
            </span>
            <span className="flex items-center space-x-1">
              <Heart className="w-4 h-4" />
              <span>{story.likes + (isLiked ? 1 : 0)}</span>
            </span>
          </div>
          <span className="text-xs bg-katha-saffron/20 text-katha-saffron px-2 py-1 rounded-full">
            {story.language.toUpperCase()}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <div className="flex space-x-2">
            <button
              onClick={handleLike}
              className={`p-2 rounded-full transition-colors ${
                isLiked ? 'bg-red-100 text-red-500' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              }`}
            >
              <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
            </button>
            <button className="p-2 bg-gray-100 text-gray-500 rounded-full hover:bg-gray-200 transition-colors">
              <MessageCircle className="w-5 h-5" />
            </button>
            <button className="p-2 bg-gray-100 text-gray-500 rounded-full hover:bg-gray-200 transition-colors" onClick={handleShare}>
              <Share2 className="w-5 h-5" />
            </button>
          </div>
          {/* Share Message */}
          {shareMessage && (
            <div className="absolute -top-10 right-0 bg-gray-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
              {shareMessage}
            </div>
          )}

          <button className="text-katha-saffron font-medium text-sm hover:underline">
            Continue Story
          </button>
        </div>
      </div>
    </div>
  )
}

const StoryFeed = () => {
  const [stories, setStories] = useState(mockStories)
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()

  const handlePlay = (story) => {
    console.log('Playing story:', story.title)
    // In a real app, this would play the audio
  }

  const handleCreateStory = () => {
    navigate('/record')
  }

  const loadMoreStories = () => {
    setIsLoading(true)
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false)
    }, 1000)
  }

  return (
    <div className="min-h-screen bg-katha-sand">
      {/* Header */}
      <div className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-katha-teal font-devanagari">Katha</h1>
              <p className="text-sm text-gray-500">Collaborative Stories</p>
            </div>
            <button
              onClick={handleCreateStory}
              className="btn-primary flex items-center space-x-2"
            >
              <Plus className="w-5 h-5" />
              <span>New Story</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stories Grid */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stories.map((story) => (
            <AudioCard key={story.id} story={story} onPlay={handlePlay} />
          ))}
        </div>

        {/* Load More */}
        <div className="text-center mt-8">
          <button
            onClick={loadMoreStories}
            disabled={isLoading}
            className="btn-secondary disabled:opacity-50"
          >
            {isLoading ? 'Loading...' : 'Load More Stories'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default StoryFeed
