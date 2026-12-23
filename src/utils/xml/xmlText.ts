const CHARS_OUTSIDE_XML_1_0 = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

export const xmlText = (value: string): string => value.replace(CHARS_OUTSIDE_XML_1_0, '');
