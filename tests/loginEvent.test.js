const LoginEvent = require('../src/models/LoginEvent');

test('email is normalised so failed logins cannot be hidden from the risk engine', () => {
  const event = new LoginEvent({ email: '  SAM@Demo.Local ', decision: 'fail' });
  expect(event.email).toBe('sam@demo.local');
});
