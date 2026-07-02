const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "compound-beta";

export async function callGroq(messages, systemPrompt = "", temperature = 0.7) {
  const apiKey = localStorage.getItem("groq_api_key");
  if (!apiKey) throw new Error("No Groq API key set. Please add your key in Settings.");

  const payload = {
    model: MODEL,
    temperature,
    max_tokens: 4096,
    messages: [
      ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
      ...messages,
    ],
  };

  const res = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Groq API error: ${res.status}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content || "";
}

export async function callGroqJSON(messages, systemPrompt = "") {
  const text = await callGroq(messages, systemPrompt, 0.3);
  const match = text.match(/```json\s*([\s\S]*?)```/) || text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  try {
    return JSON.parse(match ? match[1] || match[0] : text);
  } catch {
    const cleaned = text.replace(/```json|```/g, "").trim();
    return JSON.parse(cleaned);
  }
}
