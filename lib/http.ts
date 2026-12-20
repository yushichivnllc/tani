/** Read a JSON response without exposing HTML error pages or JSON parser errors to users. */
export async function readJsonResponse(response: Response, fallbackMessage: string): Promise<any> {
  let data: any;
  try {
    const text = await response.text();
    data = JSON.parse(text);
  } catch {
    throw new Error(fallbackMessage);
  }
  if (!response.ok) {
    const message = typeof data?.error === 'string' && data.error.length <= 300 ? data.error : fallbackMessage;
    throw new Error(message);
  }
  return data;
}
