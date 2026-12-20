export function inspectText(text: string) {
  return {
    lines: text ? text.split(/\r\n|\n|\r/).length : 0,
    words: text.match(/\S+/g)?.length ?? 0,
    formatted: text ? formatJson(text) : null,
  };
}

function formatJson(text: string) {
  try {
    const output = JSON.stringify(JSON.parse(text), null, 2);
    return output.length <= 512 * 1024 ? output + "\n" : null;
  } catch {
    return null;
  }
}
