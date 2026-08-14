export async function callHttpRequest(config: any, prevOutput: any): Promise<any> {
  const url = config.url as string;
  const method = (config.method ?? 'GET') as string;

  if (!url) {
    throw new Error('http_request requires a url');
  }

  const body = config.body
    ? JSON.stringify(interpolate(config.body, prevOutput))
    : undefined;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(config.headers ?? {}),
      },
      body,
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(
        `http_request failed: ${res.status} ${res.statusText}`
      );
    }

    const contentType = res.headers.get('content-type') ?? '';

    return contentType.includes('application/json')
      ? await res.json()
      : { text: await res.text() };
  } catch (e: any) {
    if (e?.name === 'AbortError') {
      throw new Error(`http_request timed out after 10 seconds: ${url}`);
    }

    throw e;
  } finally {
    clearTimeout(timeout);
  }
}

function interpolate(obj: any, prevOutput: any) {
  const str = JSON.stringify(obj).replace(
    /"\{\{prev\.(\w+)\}\}"/g,
    (_, k) => JSON.stringify(prevOutput?.[k] ?? null)
  );

  return JSON.parse(str);
}