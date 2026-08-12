// Real Groq call, falls back to a disclosed stub if GROQ_API_KEY is unset.
export async function callLLM(config: any, prevOutput: any): Promise<any> {
  const prompt = renderTemplate(config.prompt ?? 'Say hello.', prevOutput);

  if (!process.env.GROQ_API_KEY) {
    await sleep(800); // disclosed artificial delay
    return { stubbed: true, text: `[STUBBED RESPONSE] for prompt: ${prompt}`, sentiment: 'positive' };
  }

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
    }),
  });
  if (!res.ok) throw new Error(`Groq error ${res.status}: ${await res.text()}`);
  const data: any = await res.json();
  const text = data.choices?.[0]?.message?.content ?? '';
  // naive sentiment extraction for the conditional_branch demo step
  const sentiment = /positive|good|great|yes/i.test(text) ? 'positive' : 'negative';
  return { text, sentiment };
}

function renderTemplate(template: string, prevOutput: any) {
  return template.replace(/\{\{prev\.(\w+)\}\}/g, (_, key) => prevOutput?.[key] ?? '');
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}