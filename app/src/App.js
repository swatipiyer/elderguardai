import React from 'react';
import CallScreener from './CallScreener';

function App() {
  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-2">
          🛡️ ScamShield
        </h1>
        <p className="text-gray-600">
          Protecting Seniors from AI-Powered Scams
        </p>
      </div>
      <CallScreener />
    </div>
  );
}

export default App;
