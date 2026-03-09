export async function extractText(htmlOrText: string): Promise<string> {
  return htmlOrText.replace(/\s+/g, " ").trim();
}