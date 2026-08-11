const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

export async function geminiSend(systemPrompt, history, userMessage) {
  const contents = [];
  if (systemPrompt) {
    contents.push({ role: 'user', parts: [{ text: 'SYSTEM INSTRUCTION: ' + systemPrompt }] });
    contents.push({ role: 'model', parts: [{ text: 'Understood. I will follow these instructions.' }] });
  }
  for (const m of history) contents.push(m);
  if (userMessage) contents.push({ role: 'user', parts: [{ text: userMessage }] });

  const res = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents,
      generationConfig: {
        maxOutputTokens: 800,
        temperature: 0.8,
        thinkingConfig: { thinkingBudget: 0 }
      }
    })
  });

  if (!res.ok) {
    let detail = 'HTTP ' + res.status;
    try {
      const errData = await res.json();
      if (errData.error?.message) detail = errData.error.message;
    } catch (_) {}
    throw new Error(detail);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Pusta odpowiedź z modelu');
  return text.trim();
}

export async function geminiRaw(prompt) {
  const res = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 1500,
        temperature: 0.3,
        thinkingConfig: { thinkingBudget: 0 }
      }
    })
  });
  if (!res.ok) {
    let detail = 'HTTP ' + res.status;
    try {
      const errData = await res.json();
      if (errData.error?.message) detail = errData.error.message;
    } catch (_) {}
    throw new Error(detail);
  }
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

export const SCENARIOS = {
  client: {
    label: 'Rozmowa z klientem',
    system: "You are a customer calling a company to inquire about their software product. The user is the customer service representative. Ask about features, pricing, and delivery. Be polite but persistent. Keep your responses to 2-3 sentences. Start the conversation."
  },
  hr: {
    label: 'Rozmowa rekrutacyjna',
    system: "You are an HR recruiter conducting a job interview for a senior manager position at an international company. The user is the candidate. Ask professional questions about experience, leadership, and motivation. Keep responses to 2-3 sentences. Start the conversation."
  },
  meeting: {
    label: 'Meeting zespołowy',
    system: "You are a team member in a project status meeting. The user is the team lead. Discuss project progress, raise concerns about timelines, ask for guidance. Keep responses natural and concise (2-3 sentences). Start the conversation."
  },
  presentation: {
    label: 'Prezentacja projektu',
    system: "You are a board member listening to a project presentation. The user is presenting. Ask critical questions about ROI, risks, and strategy. Be professional but demanding. Keep responses to 2-3 sentences. Start by asking the user to begin their presentation."
  },
  negotiation: {
    label: 'Negocjacje kontraktu',
    system: "You are a supplier negotiating a service contract. The user is the client/buyer. Discuss pricing, payment terms, and service levels. Be professional but firm about your prices. Keep responses concise (2-3 sentences). Start the conversation by introducing your offer."
  }
};
