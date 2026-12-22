process.env.TOTP_ENC_KEY = 'a'.repeat(64);
const { encrypt, decrypt } = require('../src/utils/crypto');

test('TOTP secret round-trips through encryption (NFR2)', () => {
  const secret = 'JBSWY3DPEHPK3PXP';
  const enc = encrypt(secret);
  expect(enc).not.toContain(secret);
  expect(decrypt(enc)).toBe(secret);
});
