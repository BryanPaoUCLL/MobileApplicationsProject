describe('Game details', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/rest/v1/games?*', (request) => {
      const name = String(request.query.name ?? 'Fortnite').replace(/^eq\./, '');
      request.reply([{
        id: 'catalogue-game',
        name,
        cover_image_path: null,
        game_genres: [{ genres: { name: 'Shooter' } }],
        game_companies: [{ role: 'publisher', is_primary: true, companies: { name: 'Example publisher' } }],
      }]);
    }).as('readGame');
  });

  it('shows only the selected game’s sample purchases from both Overview entry points', () => {
    const user = {
      id: '32a8eebc-5f44-42ab-adb2-f52b3a68c29a',
      email: 'game-details@example.com',
      user_metadata: {},
    };
    const tokenBody = btoa(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600 }));
    cy.intercept('POST', '**/auth/v1/token?grant_type=password', {
      user,
      access_token: `eyJhbGciOiJIUzI1NiJ9.${tokenBody}.signature`,
      refresh_token: 'mock-refresh-token',
      expires_in: 3600,
      token_type: 'bearer',
    });

    cy.visit('/login');
    cy.get('[data-testid="email-input"]').type(user.email);
    cy.get('[data-testid="password-input"]').type('mock-password');
    cy.get('[data-testid="login-button"]').click();
    cy.location('pathname').should('eq', '/overview');
    cy.contains('Overwatch 2 ›').click();
    cy.wait('@readGame');
    cy.get('[data-testid="game-details"]:visible').within(() => {
      cy.contains('Microtransactions').should('be.visible');
      cy.contains('Publisher: Example publisher').should('be.visible');
      cy.contains('Premium Battle Pass').should('be.visible');
      cy.contains('1,000 V-Bucks').should('not.exist');
    });

    cy.contains('Back to Overview').click();
    cy.location('pathname').should('eq', '/overview');
    cy.contains('button:visible', '1,000 V-Bucks').click();
    cy.wait('@readGame');
    cy.location('pathname').should('eq', '/game');
    cy.get('[data-testid="game-details"]:visible').within(() => {
      cy.contains('Fortnite').should('be.visible');
      cy.contains('1,000 V-Bucks').should('be.visible');
      cy.contains('Premium Battle Pass').should('not.exist');
    });
  });

  it('opens a shared game URL without showing purchase details to a guest', () => {
    cy.visit('/game?name=Fortnite');
    cy.wait('@readGame');
    cy.contains('Fortnite').should('be.visible');
    cy.contains('Log in to see example purchases for this game.').should('be.visible');
    cy.contains('1,000 V-Bucks').should('not.exist');
  });

  it('opens a catalogue card and returns to the filtered Games page', () => {
    cy.visit('/games');
    cy.wait('@readGame');
    cy.get('[aria-label="Search games"]').type('Fort');
    cy.contains('a', 'Fortnite')
      .should('have.css', 'flex-basis', '260px')
      .and('have.css', 'border-radius', '18px');
    cy.contains('a', 'Fortnite').click();
    cy.wait('@readGame');
    cy.location('pathname').should('eq', '/game');
    cy.contains('Publisher: Example publisher').should('be.visible');
    cy.contains('Back to Games').click();
    cy.location('pathname').should('eq', '/games');
    cy.get('[aria-label="Search games"]:visible').should('have.value', 'Fort');
  });
});
