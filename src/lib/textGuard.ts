function cleaned(value: string) {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

export function plainLine(value: string, max: number) {
  return cleaned(value).replace(/\s+/g, " ").trim().slice(0, max);
}

export function plainBlock(value: string, max: number) {
  return cleaned(value).replace(/\r\n/g, "\n").trim().slice(0, max);
}
