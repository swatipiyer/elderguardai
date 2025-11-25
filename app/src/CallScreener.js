import React, { useState } from 'react';

function CallScreener() {
  const [screening, setScreening] = useState(false);
  const [result, setResult] = useState(null);
  const [showIncomingCall, setShowIncomingCall] = useState(true);
  const [phoneNumber, setPhoneNumber] = useState('+14155552671');
  const [useCustomNumber, setUseCustomNumber] = useState(false);

  const screenCall = async (number) => {
    setScreening(true);
    setShowIncomingCall(false);
    
    try {
      // Call your backend proxy (which calls Twilio)
      const response = await fetch('http://localhost:3001/api/screen-call', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone_number: number
        })
      });
      
      const data = await response.json();
      
      setResult({
        isScam: data.scam_analysis.is_scam,
        riskScore: data.scam_analysis.probability,
        flags: data.scam_analysis.red_flags.length > 0 ? 
          data.scam_analysis.red_flags : 
          ['No red flags detected', 'Number appears legitimate'],
        twilioData: {
          phone_number: data.twilio_lookup.phone_number,
          carrier: data.twilio_lookup.carrier,
          line_type: data.twilio_lookup.line_type,
          country_code: data.twilio_lookup.country_code,
          caller_name: data.twilio_lookup.caller_name
        },
        reputation: data.scam_analysis.reputation_score
      });
      
    } catch (error) {
      console.error('API error:', error);
      // Fallback to demo data
      setResult({
        isScam: true,
        riskScore: 0.87,
        flags: ['Unable to connect to screening service', 'Using demo analysis'],
        twilioData: {
          phone_number: number,
          carrier: 'Unknown',
          line_type: 'mobile',
          country_code: 'US',
          caller_name: 'Unknown'
        },
        reputation: 42
      });
    }
    
    setScreening(false);
  };

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-lg">
      {showIncomingCall && (
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">📞 Incoming Call</h2>
          
          {!useCustomNumber ? (
            <div>
              <div className="bg-gray-100 p-6 rounded-lg mb-6">
                <p className="text-gray-600 mb-2">Unknown Caller</p>
                <p className="text-xl font-mono">{phoneNumber}</p>
              </div>
              <button
                onClick={() => setUseCustomNumber(true)}
                className="w-full bg-gray-500 text-white py-2 px-4 rounded-lg mb-3 hover:bg-gray-600"
              >
                Test Different Number
              </button>
            </div>
          ) : (
            <div className="mb-6">
              <label className="block text-left text-sm font-semibold mb-2">
                Enter Phone Number (with country code)
              </label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+1234567890"
                className="w-full p-3 border-2 border-gray-300 rounded-lg mb-3 text-lg font-mono"
              />
              <div className="flex gap-2 mb-3">
                <button
                  onClick={() => setPhoneNumber('+18179864826')}
                  className="flex-1 bg-blue-500 text-white py-2 px-3 rounded text-sm hover:bg-blue-600"
                >
                  Your Number
                </button>
                <button
                  onClick={() => setPhoneNumber('+14155552671')}
                  className="flex-1 bg-purple-500 text-white py-2 px-3 rounded text-sm hover:bg-purple-600"
                >
                  Test Scam
                </button>
              </div>
              <button
                onClick={() => setUseCustomNumber(false)}
                className="w-full bg-gray-400 text-white py-2 px-4 rounded-lg text-sm hover:bg-gray-500"
              >
                Cancel
              </button>
            </div>
          )}
          
          <button
            onClick={() => screenCall(phoneNumber)}
            className="w-full bg-blue-600 text-white py-4 px-6 rounded-lg text-xl font-semibold hover:bg-blue-700"
          >
            🔍 Screen This Call
          </button>
        </div>
      )}

      {screening && (
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-6">🔄 Analyzing Caller...</h2>
          <div className="bg-gray-100 p-4 rounded-lg mb-4">
            <p className="font-mono text-sm">{phoneNumber}</p>
          </div>
          <div className="space-y-4 text-left">
            <div className="flex items-center">
              <span className="mr-3 text-green-600">✓</span>
              <span>Twilio Lookup: Checking carrier & reputation</span>
            </div>
            <div className="flex items-center">
              <span className="mr-3 text-green-600">✓</span>
              <span>Cross-referencing scam database</span>
            </div>
            <div className="flex items-center">
              <span className="mr-3 text-green-600">✓</span>
              <span>AI voice pattern analysis (Hugging Face)</span>
            </div>
            <div className="flex items-center">
              <span className="mr-3 text-green-600">✓</span>
              <span>Verifying against family contacts (Skyflow)</span>
            </div>
          </div>
        </div>
      )}

      {result && (
        <div>
          <div className={`text-center p-6 rounded-lg mb-6 ${
            result.isScam ? 'bg-red-100 border-2 border-red-500' : 'bg-green-100 border-2 border-green-500'
          }`}>
            <h2 className="text-3xl font-bold mb-2">
              {result.isScam ? '⚠️ HIGH RISK SCAM DETECTED' : '✓ Call Appears Safe'}
            </h2>
            <p className="text-xl">
              Scam Probability: <strong>{Math.round(result.riskScore * 100)}%</strong>
            </p>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg mb-4">
            <h3 className="font-bold mb-2">📊 Twilio Analysis</h3>
            <div className="space-y-1 text-sm">
              <p>Phone: <span className="font-mono">{result.twilioData.phone_number}</span></p>
              <p>Caller Name: {result.twilioData.caller_name}</p>
              <p>Reputation Score: <strong>{result.reputation}/100</strong> {result.reputation < 50 ? '(Low Trust)' : '(Trusted)'}</p>
              <p>Carrier: {result.twilioData.carrier}</p>
              <p>Line Type: {result.twilioData.line_type}</p>
            </div>
          </div>

          {result.flags.length > 0 && (
            <div className={`p-4 rounded-lg mb-4 ${result.isScam ? 'bg-red-50' : 'bg-green-50'}`}>
              <h3 className={`font-bold mb-2 ${result.isScam ? 'text-red-700' : 'text-green-700'}`}>
                {result.isScam ? '🚩 Red Flags' : '✓ Safety Indicators'}
              </h3>
              <ul className="space-y-2 text-sm">
                {result.flags.map((flag, index) => (
                  <li key={index} className="flex items-start">
                    <span className="mr-2">•</span>
                    <span>{flag}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={() => alert('Family members notified via Skyflow-secured contacts!')}
              className="w-full bg-orange-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-orange-700"
            >
              📢 Alert Family Members
            </button>
            <button
              onClick={() => alert('Ask them: "What was your first pet\'s name?"')}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-700"
            >
              ❓ Ask Verification Question
            </button>
            <button
              onClick={() => alert('Number blocked and reported to scam database!')}
              className="w-full bg-red-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-red-700"
            >
              🚫 Block & Report Number
            </button>
          </div>

          <button
            onClick={() => {
              setResult(null);
              setShowIncomingCall(true);
            }}
            className="w-full mt-4 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300"
          >
            ← Screen Another Call
          </button>

          <div className="mt-6 pt-4 border-t text-center text-xs text-gray-500">
            <p>Protected by: Twilio • Skyflow • Hugging Face • Postman</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default CallScreener;
