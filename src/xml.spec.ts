import assert from 'node:assert/strict';
import { describe, it } from '@jest/globals';
import { toXml } from './xml.ts';

const testCase = (name: string, text?: string) => ({ name: 'testCase', attributes: { name }, text });

describe('toXml', () => {
  it('nests and indents children', () => {
    assert.equal(toXml({ name: 'a', children: [{ name: 'b' }] }), '<a>\n  <b/>\n</a>');
  });

  it('escapes markup and whitespace in attributes', () => {
    assert.equal(toXml(testCase('a<b> & "c"\n\td\r')), 
      '<testCase name="a&lt;b&gt; &amp; &quot;c&quot;&#10;&#9;d&#13;"/>');
  });

  it('escapes markup in text but keeps its line breaks', () => {
    assert.equal(toXml(testCase('t', 'x ]]> <y> & "z"\r\n')), 
      '<testCase name="t">x ]]&gt; &lt;y&gt; &amp; "z"&#13;\n</testCase>');
  });

  it('drops only the characters XML 1.0 forbids', () => {
    assert.equal(toXml(testCase(`\u001b[31mred\u001b[39m\u0000\u0008\uFFFE${String.fromCharCode(0xd800)} ok 🎉`)), 
      '<testCase name="[31mred[39m ok 🎉"/>');
  });
});
