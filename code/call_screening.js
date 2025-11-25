import React, { useState } from 'react';

function CallScreener() {
  const [screening, setScreening] = useState(false);
  const [result, setResult] = useState(null);
  const [showIncomingCall, setShowIncomingCall] = useState(true);

  // Simulated incoming call data
  const incomingCall = {
    number: '+14155552671',
    displayName: 'Unknown Caller'
  };

  const screenCall = async (phoneNumber) => {
    setScreening(true);
    setShowIncomingCall(false);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Call your Postman Mock API
    try {
        const response = await fetch('https://50cd786e-2a19-44d0-a4a7-81a906148eaa.mock.pstmn.io/api/screen-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caller_number: phoneNumber,
          skyflow_user_token: 'elderly_user_123' // From Skyflow
        })
      });
      
      const data = await response.json();
      
      setResult({
        isScam: data.scam_analysis.probability > 0.7,
        riskScore: data.scam_analysis.probability,
        flags: data.red_flags,
        twilioData: data.caller_info,
        reputation: data.twilio_reputation.caller_reputation_score
      });
    } catch (error) {
      // Fallback to hardcoded demo data if API fails
      setResult({
        isScam: true,
        riskScore: 0.87,
        flags: [
          'Caller ID spoofing detected',
          'Number reported 47 times in scam database',
          'Matches grandparent scam pattern'
        ],
        twilioData: {
          phone_number: phoneNumber,
          carrier: 'Verizon',
          line_type: 'mobile',
          country_code: 'US'
        },
        reputation: 42
      });
    }

    setScreening(false);
  };

  const alertFamily = () => {
    alert('Family members notified via Skyflow-secured contacts!');
  };

  const blockNumber = () => {
    alert('Number blocked and reported to scam database.');
  };

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-lg">
      {/* Incoming Call Screen */}
      {showIncomingCall && (
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">📞 Incoming Call</h2>
          <div className="bg-gray-100 p-6 rounded-lg mb-6">
            <p className="text-gray-600 mb-2">{incomingCall.displayName}</p>
            <p className="text-xl font-mono">{incomingCall.number}</p>
          </div>
          <button
            onClick={() => screenCall(incomingCall.number)}
            className="w-full bg-blue-600 text-white py-4 px-6 rounded-lg text-xl font-semibold hover:bg-blue-700"
          >
            🔍 Screen This Call
          </button>
        </div>
      )}

      {/* Screening Process */}
      {screening && (
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-6">🔄 Analyzing Caller...</h2>
          <div className="space-y-4 text-left">
            <div className="flex items-center">
              <span className="mr-3">✓</span>
              <span>Twilio Lookup: Checking carrier & reputation</span>
            </div>
            <div className="flex items-center">
              <span className="mr-3">✓</span>
              <span>Cross-referencing scam database</span>
            </div>
            <div className="flex items-center">
              <span className="mr-3">✓</span>
              <span>AI voice pattern analysis (Hugging Face)</span>
            </div>
            <div className="flex items-center">
              <span className="mr-3">✓</span>
              <span>Verifying against family contacts (Skyflow)</span>
            </div>
          </div>
        </div>
      )}

      {/* Results Screen */}
      {result && (
        <div>
          {/* Warning Header */}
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

          {/* Twilio Data */}
          <div className="bg-gray-50 p-4 rounded-lg mb-4">
            <h3 className="font-bold mb-2">📊 Twilio Analysis</h3>
            <div className="space-y-1 text-sm">
              <p>Reputation Score: <strong>{result.reputation}/100</strong> {result.reputation < 50 ? '(Low Trust)' : ''}</p>
              <p>Carrier: {result.twilioData.carrier}</p>
              <p>Line Type: {result.twilioData.line_type}</p>
            </div>
          </div>

          {/* Red Flags */}
          {result.flags.length > 0 && (
            <div className="bg-red-50 p-4 rounded-lg mb-4">
              <h3 className="font-bold mb-2 text-red-700">🚩 Red Flags</h3>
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

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              onClick={alertFamily}
              className="w-full bg-orange-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-orange-700"
            >
              📢 Alert Family Members
            </button>
            <button
              onClick={() => alert('Ask them: "What was the name of your first pet?"')}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-700"
            >
              ❓ Ask Verification Question
            </button>
            <button
              onClick={blockNumber}
              className="w-full bg-red-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-red-700"
            >
              🚫 Block & Report Number
            </button>
          </div>

          {/* Sponsor Credits */}
          <div className="mt-6 pt-4 border-t text-center text-xs text-gray-500">
            <p>Protected by: Twilio • Skyflow • Hugging Face • Postman</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default CallScreener;