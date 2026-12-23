// The integration tests trust this reader to reject bad reports, so it is tested too.
import { expect, it } from '@jest/globals';
import { parseXml } from './helpers.ts';

it.each(['<a></a>', '<a></a >', '<a></a\n>', '<a></a\t\n >'])('accepts the closing tag in %j', (xml) => {
  expect(parseXml(xml)).toMatchObject({ name: 'a', children: [] });
});

it.each([
  ['<a></b>', 'mismatched closing tag'],
  ['<a></a b>', 'mismatched closing tag'],
  ['<a>', 'unclosed element'],
  ['<a b=c/>', 'malformed tag'],
  ['<a b="<"/>', 'malformed XML'],
  ['<a>&nbsp;</a>', 'unescaped "&"'],
  ['<a>\u0000</a>', 'character XML 1.0 forbids'],
  ['<a/><a/>', 'expected one root element'],
])('rejects %j', (xml, reason) => {
  expect(() => parseXml(xml)).toThrow(reason);
});

it.each(['&#0;', '&#55296;', '&#65534;'])('rejects the forbidden character reference %s', (reference) => {
  expect(() => parseXml(`<a b="x${reference}"/>`)).toThrow('character reference outside XML 1.0');
  expect(() => parseXml(`<a>${reference}</a>`)).toThrow('character reference outside XML 1.0');
});

it('accepts an allowed reference and an escaped ampersand', () => {
  expect(parseXml('<a b="&#9;&amp;#0;"/>').attributes.b).toBe('\t&#0;');
});
