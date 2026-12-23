import { stripVTControlCharacters } from 'node:util';

export interface XmlElement {
  name: string;
  attributes?: Record<string, string | number>;
  children?: XmlElement[];
  text?: string;
}

const CHARS_OUTSIDE_XML_1_0 = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

const clean = (value: string) => stripVTControlCharacters(value).replace(CHARS_OUTSIDE_XML_1_0, '');

export const isRepresentable = (value: string): boolean => clean(value) === value;

const escapeWith = (value: string, pattern: RegExp) =>
  clean(value).replace(pattern, (char) => ENTITIES[char] ?? `&#${char.codePointAt(0)};`);

const MARKUP_AND_WHITESPACE_A_PARSER_WOULD_NORMALIZE_IN_ATTRIBUTES = /[&<>"\t\n\r]/g;
const MARKUP_AND_CARRIAGE_RETURN_A_PARSER_WOULD_NORMALIZE_IN_TEXT = /[&<>\r]/g;

const escapeAttribute = (value: string) => escapeWith(value, MARKUP_AND_WHITESPACE_A_PARSER_WOULD_NORMALIZE_IN_ATTRIBUTES);
const escapeText = (value: string) => escapeWith(value, MARKUP_AND_CARRIAGE_RETURN_A_PARSER_WOULD_NORMALIZE_IN_TEXT);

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
