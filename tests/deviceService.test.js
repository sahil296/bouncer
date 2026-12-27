const { sign, unsign } = require('../src/services/DeviceService');

test('signed device cookie verifies', () => {
  expect(unsign(sign('abc-123'))).toBe('abc-123');
});

test('tampered device cookie is rejected', () => {
  const s = sign('abc-123');
  expect(unsign(s.replace('abc', 'xyz'))).toBeNull();
});

test.each([
  ['missing', undefined],
  ['no signature', 'abc-123'],
  ['wrong signature', 'abc-123.AAAA'],
  ['object from a "j:" cookie', { $ne: null }],
  ['array from a "j:" cookie', ['.']],
])('malicious device cookie is rejected: %s', (_name, value) => {
  expect(unsign(value)).toBeNull();
});
