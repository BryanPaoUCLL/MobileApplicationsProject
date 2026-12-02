describe('Settings', () => {
  it('lets a guest open Settings and keeps the appearance choice after reload', () => {
    cy.viewport(390, 844);
    cy.visit('/');
    cy.get('[aria-label="Open navigation menu"]').click();
    cy.contains('Settings').click();
    cy.location('pathname').should('eq', '/settings');
    cy.contains('Log in to edit your profile.').should('be.visible');
    cy.get('[role="radio"]').contains('Dark').click();
    cy.contains('[role="radio"]', 'Dark').should('have.attr', 'aria-checked', 'true');
    cy.reload();
    cy.contains('[role="radio"]', 'Dark').should('have.attr', 'aria-checked', 'true');
    cy.get('[aria-label="Open navigation menu"]').click();
    cy.contains('Games').click();
    cy.location('pathname').should('eq', '/games');
  });

  it('lets a guest change the language and switch back to the device language', () => {
    cy.viewport(390, 844);
    cy.visit('/');
    cy.get('[aria-label="Open navigation menu"]').click();
    cy.contains('Settings').click();
    cy.location('pathname').should('eq', '/settings');
    cy.get('[role="radiogroup"][aria-label="Language"]').within(() => {
      cy.get('[role="radio"]').then(($options) => {
        expect($options.toArray().map((option) => option.textContent)).to.deep.equal(['System', 'English', 'Nederlands']);
      });
      cy.contains('[role="radio"]', 'System').should('have.attr', 'aria-checked', 'true');
      cy.contains('[role="radio"]', 'Nederlands').click();
    });
    cy.get('html').should('have.attr', 'lang', 'nl');
    cy.get('[aria-label="Navigatiemenu openen"]').should('be.visible');
    cy.reload();
    cy.get('[role="radiogroup"][aria-label="Taal"]').within(() => {
      cy.contains('[role="radio"]', 'Nederlands').should('have.attr', 'aria-checked', 'true');
      cy.contains('[role="radio"]', 'Systeem').click();
    });
    cy.get('html').should('have.attr', 'lang', 'en');
    cy.get('[role="radiogroup"][aria-label="Language"]')
      .contains('[role="radio"]', 'System').should('have.attr', 'aria-checked', 'true');
  });

  it('validates, saves, and retries a profile edit with a mocked backend', () => {
    const user = {
      id: '32a8eebc-5f44-42ab-adb2-f52b3a68c29a',
      email: 'settings@example.com',
      user_metadata: {},
    };
    const tokenBody = btoa(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600 }));
    let savedName = 'Original name';
    let failSave = true;
    cy.intercept('POST', '**/auth/v1/token?grant_type=password', {
      access_token: `eyJhbGciOiJIUzI1NiJ9.${tokenBody}.signature`,
      refresh_token: 'mock-refresh-token',
      expires_in: 3600,
      token_type: 'bearer',
      user,
    });
    cy.intercept('GET', '**/rest/v1/profiles?*', (request) => {
      expect(request.query.id).to.equal(`eq.${user.id}`);
      if (String(request.query.select).startsWith('default_currency')) {
        request.reply({ default_currency: 'EUR', currencies: { minor_unit: 2 } });
        return;
      }
      request.reply({ display_name: savedName });
    }).as('readProfile');
    cy.intercept('PATCH', '**/rest/v1/profiles?*', (request) => {
      expect(request.query.id).to.equal(`eq.${user.id}`);
      expect(request.body).to.deep.equal({ display_name: 'New name' });
      if (failSave) {
        failSave = false;
        request.reply(503, { message: 'Unavailable' });
        return;
      }
      savedName = request.body.display_name;
      request.reply({ display_name: savedName });
    }).as('saveProfile');

    cy.visit('/login');
    cy.get('[data-testid="email-input"]').type(user.email);
    cy.get('[data-testid="password-input"]').type('mock-password');
    cy.get('[data-testid="login-button"]').click();
    cy.location('pathname').should('eq', '/overview');
    cy.contains('Settings').click();
    cy.wait('@readProfile');
    cy.contains(user.email).should('be.visible');
    cy.get('[aria-label="Display name"]').should('have.value', 'Original name').clear();
    cy.contains('Save profile').click();
    cy.contains('Use a display name between 1 and 80 characters.').should('be.visible');
    cy.get('[aria-label="Display name"]').type(' New name ');
    cy.contains('Save profile').click();
    cy.wait('@saveProfile');
    cy.contains('Could not save your profile. Try again.').should('be.visible');
    cy.get('[aria-label="Display name"]').should('have.value', ' New name ');
    cy.contains('Save profile').click();
    cy.wait('@saveProfile');
    cy.contains('Profile saved.').should('be.visible');
    cy.reload();
    cy.get('[aria-label="Display name"]').should('have.value', 'New name');
  });
});
