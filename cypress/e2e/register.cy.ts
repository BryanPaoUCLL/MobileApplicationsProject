describe('Email registration', () => {
  it('requests a code without sending the password, then creates the account on the same form', () => {
    const user = {
      id: '32a8eebc-5f44-42ab-adb2-f52b3a68c29a',
      email: 'registration@example.com',
      user_metadata: {},
    };
    const password = 'example-password';
    const tokenBody = btoa(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600 }));
    let accountCreated = false;
    cy.intercept('POST', '**/auth/v1/signup*', () => {
      throw new Error('Registration must not use the direct signup endpoint');
    });
    cy.intercept('POST', '**/functions/v1/register-account', (request) => {
      if (request.body.action === 'send') {
        expect(request.body).to.deep.equal({ action: 'send', email: user.email });
        expect(accountCreated).to.equal(false);
        request.alias = 'sendCode';
        request.reply({ ok: true });
        return;
      }
      request.alias = 'createAccount';
      expect(request.body).to.include({ action: 'create', email: user.email, password });
      if (request.body.code === '000000') {
        request.reply(400, { error: 'invalid_code' });
        return;
      }
      expect(request.body.code).to.equal('123456');
      accountCreated = true;
      request.reply(201, { ok: true });
    });
    cy.intercept('POST', '**/auth/v1/token?grant_type=password', (request) => {
      expect(accountCreated).to.equal(true);
      expect(request.body).to.include({ email: user.email, password });
      request.reply({
        access_token: `eyJhbGciOiJIUzI1NiJ9.${tokenBody}.signature`,
        refresh_token: 'mock-refresh-token',
        expires_in: 3600,
        token_type: 'bearer',
        user,
      });
    }).as('login');

    cy.visit('/login');
    cy.contains('Create an account').click();
    cy.location('pathname').should('eq', '/register');
    cy.get('[aria-label="Email"]').type(user.email);
    cy.get('[aria-label="Password"]').type(password);
    cy.get('[aria-label="Verification code"]').should('be.visible');
    cy.contains('Send verification code').click();
    cy.wait('@sendCode');
    cy.location('pathname').should('eq', '/register');
    cy.get('[aria-label="Password"]').should('have.value', password);
    cy.contains('Send a new code').click();
    cy.wait('@sendCode');
    cy.get('[aria-label="Verification code"]').type('000000');
    cy.get('[data-testid="registration-submit"]').click();
    cy.wait('@createAccount');
    cy.contains('Enter a valid six-digit code.').should('be.visible');
    cy.get('[aria-label="Verification code"]').clear().type('123456');
    cy.get('[data-testid="registration-submit"]').click();
    cy.wait('@createAccount');
    cy.wait('@login');
    cy.location('pathname').should('eq', '/overview');
  });
});
