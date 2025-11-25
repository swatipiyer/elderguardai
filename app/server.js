require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
app.use(cors());
app.use(express.json());

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

const anthropic = new Anthropic({
  apiKey: ANTHROPIC_API_KEY,
});

app.post('/api/screen-call', async (req, res) => {
  const { phone_number, call_transcript } = req.body;

  console.log('\n========================================');
  console.log('🔍 NEW CALL SCREENING REQUEST');
  console.log('========================================');
  console.log('Phone:', phone_number);
  console.log('Transcript:', call_transcript ? `"${call_transcript.substring(0, 100)}..."` : 'None provided');

  try {
    // 1. Get Twilio data
    console.log('\n📞 Step 1: Calling Twilio Lookup API...');
    const twilioResponse = await fetch(
      `https://lookups.twilio.com/v2/PhoneNumbers/${encodeURIComponent(phone_number)}?Fields=line_type_intelligence,caller_name`,
      {
        method: 'GET',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64')
        }
      }
    );

    const twilioData = await twilioResponse.json();
    console.log('✅ Twilio data received');
    console.log('   Carrier:', twilioData.line_type_intelligence?.carrier_name || 'Unknown');
    console.log('   Line Type:', twilioData.line_type_intelligence?.type || 'Unknown');

    // 2. Analyze with REAL Claude AI
    console.log('\n🤖 Step 2: Sending to Claude AI...');
    const claudeAnalysis = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages: [{
        role: "user",
        content: `You are an expert scam detection AI protecting elderly users from fraud.

Phone Number: ${phone_number}
Carrier: ${twilioData.line_type_intelligence?.carrier_name || 'Unknown'}
Line Type: ${twilioData.line_type_intelligence?.type || 'Unknown'}
Caller Name: ${twilioData.caller_name?.caller_name || 'Unknown'}
${call_transcript ? `\nCall Transcript:\n"${call_transcript}"` : ''}

Analyze this call for scam indicators. Consider:
- Grandparent scam patterns (fake emergencies, requests for money, urgency, "don't tell anyone")
- Government/IRS impersonation (threats of arrest, warrants, immediate payment)
- Tech support scams (virus warnings, remote access requests, unnecessary services)
- Romance scams (requests for money, gift cards, cryptocurrency)
- Banking/financial fraud (account suspensions, verification requests)
- Emotional manipulation and pressure tactics

Respond with ONLY valid JSON (no markdown, no code blocks):
{
  "is_scam": boolean,
  "confidence": number between 0 and 1,
  "scam_type": "grandparent_scam" | "government_imposter" | "tech_support" | "romance" | "banking_fraud" | "legitimate" | null,
  "red_flags": ["array of specific red flags found"],
  "reasoning": "brief 1-2 sentence explanation of your analysis",
  "recommended_action": "hang_up" | "verify_caller" | "alert_family" | "safe_to_continue"
}`
      }]
    });

    console.log('✅ Claude response received');

    // Parse Claude's response
    let aiAnalysis;
    try {
      const responseText = claudeAnalysis.content[0].text;
      console.log('\n📄 Raw Claude response:');
      console.log(responseText.substring(0, 200) + '...');

      const jsonText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      aiAnalysis = JSON.parse(jsonText);

      console.log('\n✅ Successfully parsed AI analysis');
      console.log('   Is Scam:', aiAnalysis.is_scam ? '🚨 YES' : '✓ NO');
      console.log('   Confidence:', Math.round(aiAnalysis.confidence * 100) + '%');
      console.log('   Scam Type:', aiAnalysis.scam_type || 'N/A');
      console.log('   Red Flags:', aiAnalysis.red_flags.length);

    } catch (parseError) {
      console.error('❌ Failed to parse Claude response:', parseError);
      console.error('Raw response:', claudeAnalysis.content[0].text);

      // Fallback analysis
      aiAnalysis = {
        is_scam: false,
        confidence: 0.5,
        scam_type: null,
        red_flags: ['AI parsing failed - using fallback analysis'],
        reasoning: 'Could not parse AI response, defaulting to basic detection',
        recommended_action: 'verify_caller'
      };
    }

    const reputationScore = aiAnalysis.is_scam ?
      Math.round(42 - (aiAnalysis.confidence * 30)) :
      Math.round(78 + (aiAnalysis.confidence * 20));

    const finalResponse = {
      twilio_lookup: {
        phone_number: twilioData.phone_number,
        country_code: twilioData.country_code,
        carrier: twilioData.line_type_intelligence?.carrier_name || 'Unknown',
        line_type: twilioData.line_type_intelligence?.type || 'mobile',
        caller_name: twilioData.caller_name?.caller_name || 'Unknown'
      },
      ai_analysis: {
        provider: 'Claude Sonnet 4',
        ...aiAnalysis
      },
      scam_analysis: {
        is_scam: aiAnalysis.is_scam,
        probability: aiAnalysis.confidence,
        reputation_score: reputationScore,
        red_flags: aiAnalysis.red_flags,
        scam_type: aiAnalysis.scam_type,
        recommended_action: aiAnalysis.recommended_action,
        reasoning: aiAnalysis.reasoning
      }
    };

    console.log('\n📤 Sending response to frontend');
    console.log('========================================\n');

    res.json(finalResponse);

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    if (error.message.includes('credit balance')) {
      console.error('💳 OUT OF CREDITS - Please add credits at https://console.anthropic.com/settings/billing');
    }
    console.error('Stack:', error.stack);

    res.status(500).json({
      error: 'Failed to analyze call',
      details: error.message
    });
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log('\n✅ ScamShield AI Server Started');
  console.log('================================');
  console.log('Port:', PORT);
  console.log('Endpoints: POST /api/screen-call');
  console.log('Powered by: Twilio + Claude Sonnet 4\n');
});