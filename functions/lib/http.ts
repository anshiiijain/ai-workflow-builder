export async function callHttpRequest(config: any, prevOutput: any): Promise<any> {
  const url = config.url as string;
  const method = (config.method ?? 'GET') as string;
  const body = config.body ? JSON.stringify(interpolate(config.body, prevOutput)) : undefined;

  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(config.headers ?? {}) },
    body,
  });
  if (!res.ok) throw new Error(`http_request failed: ${res.status} ${res.statusText}`);
  const contentType = res.headers.get('content-type') ?? '';
  return contentType.includes('application/json') ? await res.json() : { text: await res.text() };
}

function interpolate(obj: any, prevOutput: any) {
  const str = JSON.stringify(obj).replace(/"\{\{prev\.(\w+)\}\}"/g, (_, k) =>
    JSON.stringify(prevOutput?.[k] ?? null)
  );
  return JSON.parse(str);
}