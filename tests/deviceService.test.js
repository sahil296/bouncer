const { sign, unsign } = require('../src/services/DeviceService');

test('signed device cookie verifies', () => {
  expect(unsign(sign('abc-123'))).toBe('abc-123');
});

test('tampered device cookie is rejected', () => {
  const s = sign('abc-123');
  expect(unsign(s.replace('abc', 'xyz'))).toBeNull();
});
