import React from 'react'

const TailwindTest = () => {
  return (
    <div className="min-h-screen bg-katha-sand p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-katha-teal mb-6">Tailwind Test</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="card">
            <h2 className="text-xl font-semibold mb-2">Card 1</h2>
            <p className="text-gray-600">This should have proper styling</p>
          </div>
          <div className="card">
            <h2 className="text-xl font-semibold mb-2">Card 2</h2>
            <p className="text-gray-600">This should have proper styling</p>
          </div>
          <div className="card">
            <h2 className="text-xl font-semibold mb-2">Card 3</h2>
            <p className="text-gray-600">This should have proper styling</p>
          </div>
        </div>

        <div className="flex space-x-4 mb-8">
          <button className="btn-primary">Primary Button</button>
          <button className="btn-secondary">Secondary Button</button>
        </div>

        <div className="bg-white rounded-lg p-6 border border-gray-200">
          <h3 className="text-2xl font-bold text-katha-saffron mb-4">Color Test</h3>
          <div className="flex space-x-4">
            <div className="w-16 h-16 bg-katha-saffron rounded-full"></div>
            <div className="w-16 h-16 bg-katha-teal rounded-full"></div>
            <div className="w-16 h-16 bg-katha-sand rounded-full border border-gray-300"></div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TailwindTest
