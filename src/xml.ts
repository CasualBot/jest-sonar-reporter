import { stripVTControlCharacters } from 'node:util';

export interface XmlElement {
  name: string;
  attributes?: Record<string, string | number>;
  children?: XmlElement[];
  text?: string;
}

// Anything outside the XML 1.0 `Char` production makes SonarQube reject the whole report.
const INVALID_XML_CHARS = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

const clean = (value: string) => stripVTControlCharacters(value).replace(INVALID_XML_CHARS, '');

/** True when `value` survives the XML writer unchanged. */
export const isRepresentable = (value: string): boolean => clean(value) === value;

const escapeWith = (value: string, pattern: RegExp) =>
  clean(value).replace(pattern, (char) => ENTITIES[char] ?? `&#${char.codePointAt(0)};`);

// A parser normalizes raw whitespace in attributes (and raw CR anywhere), so those are encoded.
const escapeAttribute = (value: string) => escapeWith(value, /[&<>"\t\n\r]/g);
const escapeText = (value: string) => escapeWith(value, /[&<>\r]/g);

export function toXml({ name, attributes = {}, children = [], text }: XmlElement, indent = ''): string {
  const open = Object.entries(attributes).reduce(
    (tag, [key, value]) => `${tag} ${key}="${escapeAttribute(String(value))}"`,
    `${indent}<${name}`,
  );
  if (text !== undefined) {
    return `${open}>${escapeText(text)}</${name}>`;
  }
  if (children.length === 0) {
    return `${open}/>`;
  }
  const body = children.map((child) => toXml(child, `${indent}  `)).join('\n');
  return `${open}>\n${body}\n${indent}</${name}>`;
}
