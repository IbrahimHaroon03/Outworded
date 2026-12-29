// Words that came from someone's phone, with hidden characters taken out and kept short.
export const clean = (text, longest) =>
  String(text || '')
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, '')
    .trim()
    .slice(0, longest);
export const cleanName = name => clean(name, 16) || 'Someone';
