// The integration tests trust this reader to reject bad reports, so it is tested too.
const { parseXml } = require('./helpers.cjs');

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
