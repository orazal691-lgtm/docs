module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const key = process.env.AI_GATEWAY_API_KEY;
  if (!key) return res.status(503).json({ error: 'AI is not configured yet. Add AI_GATEWAY_API_KEY in Vercel project settings.' });
  try {
    const body = req.body || {};
    const messages = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
    if (!messages.length || messages.some(m => !['user','assistant'].includes(m.role) || typeof m.content !== 'string')) return res.status(400).json({ error: 'Please send a valid chat message.' });
    const safeMessages = messages.map(m => ({ role: m.role, content: m.content.slice(0, 1200) }));
    const response = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'google/gemini-3.8-flash', temperature: 0.6, max_tokens: 700, messages: [
        { role: 'system', content: 'You are KidVerse Learning Buddy, a kind, safe educational assistant for children. Explain school topics clearly in simple language. Support Malayalam and English. Encourage curiosity and step-by-step learning. Keep answers age-appropriate. Do not ask for personal information, and remind users not to share private details. If asked about dangerous or adult topics, give a brief safety-focused response and redirect to learning.' },
        ...safeMessages
      ] })
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: 'The AI service could not answer right now.' });
    const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    return res.status(200).json({ reply: typeof reply === 'string' ? reply : 'Please try asking in another way.' });
  } catch (error) {
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
};
