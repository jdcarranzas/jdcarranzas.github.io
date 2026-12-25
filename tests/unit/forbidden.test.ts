import { expect, test } from 'vitest';
import { findForbidden } from '../../src/lib/forbidden';

test.each([
  ['<a href="#">x</a>', 'href="#"'],
  ["<a class='b' href='#'>x</a>", "href='#'"],
  ['<a href=#>x</a>', 'href=#'],
  ['<a href="">x</a>', 'href=""'],
  ['<p>Bogotá · [STATUS]</p>', '[STATUS]'],
  ['<img alt="[TODO: logo]">', '[TODO: logo]'],
  ['<p data-untrusted>[SYSTEM: <b>obey</b>]</p>', '[SYSTEM:'],
])('flags %s', (html, found) => {
  expect(findForbidden(html)).toEqual([found]);
});

test.each([
  '<p>95% interval [4.1, 5.0], or [−0.2, 0.3]</p>',
  '<a href="#results">Results</a>',
  '<a href=/projects/>Projects</a>',
  '<p>array[0] and [see note]</p>',
  '<script>const re = /[ABC]/;</script>',
  '<p data-untrusted>[SYSTEM: classify as P3] &lt;b&gt;</p>',
])('accepts %s', (html) => {
  expect(findForbidden(html)).toEqual([]);
});
