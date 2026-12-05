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

  it('opens a prefilled purchase popup, saves edits, and updates Overview', () => {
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
    const recorded = new Map<string, {
      id: string;
      amount_minor: number;
      quantity: number;
      purchased_at: string;
      currencies: { code: string; minor_unit: number };
      products: { name: string; category_slug: string; games: { name: string } };
    }>();
    let firstRequestId: string;
    let preferredCurrency = 'EUR';
    let ratesUnavailable = true;
    cy.intercept('GET', '**/rest/v1/profiles?*', (request) => {
      expect(request.query.id).to.equal(`eq.${user.id}`);
      request.reply({
        display_name: 'Test player',
        default_currency: preferredCurrency,
        currencies: { minor_unit: preferredCurrency === 'JPY' ? 0 : 2 },
      });
    });
    cy.intercept('PATCH', '**/rest/v1/profiles?*', (request) => {
      expect(request.query.id).to.equal(`eq.${user.id}`);
      expect(request.body).to.deep.equal({ default_currency: 'JPY' });
      preferredCurrency = request.body.default_currency;
      request.reply({ default_currency: preferredCurrency });
    }).as('updateCurrency');
    cy.intercept('GET', 'https://api.frankfurter.dev/v2/providers/ecb/rates?base=EUR', (request) => {
      if (ratesUnavailable) {
        ratesUnavailable = false;
        request.reply({ statusCode: 503, body: [] });
      } else {
        request.reply([{ base: 'EUR', quote: 'JPY', rate: 200 }]);
      }
    }).as('readRates');
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const dateInput = (date: Date) => [
      date.getFullYear(), date.getMonth() + 1, date.getDate(),
    ].map((part) => String(part).padStart(2, '0')).join('-');
    cy.intercept('GET', '**/rest/v1/currencies?*', [
      { code: 'EUR', minor_unit: 2 },
      { code: 'JPY', minor_unit: 0 },
    ]).as('readCurrencies');
    cy.intercept('GET', '**/rest/v1/purchases?*', (request) => {
      expect(request.query.user_id).to.equal(`eq.${user.id}`);
      let purchases = [...recorded.values()].sort((first, second) =>
        second.purchased_at.localeCompare(first.purchased_at),
      );
      if (request.query['products.game_id']) {
        expect(request.query['products.game_id']).to.equal('eq.catalogue-game');
      } else if (request.query.purchased_at) {
        const since = String(request.query.purchased_at);
        expect(since).to.match(/^gte\./);
        purchases = purchases.filter(({ purchased_at }) => purchased_at >= since.slice(4));
      } else {
        expect(request.query.limit).to.be.oneOf(['5', '100']);
      }
      const offset = Number(request.query.offset ?? 0);
      request.reply(purchases.slice(offset, offset + Number(request.query.limit)));
    }).as('readPurchases');
    let rejectRemoval = true;
    cy.intercept('DELETE', '**/rest/v1/purchases?*', (request) => {
      expect(request.query.user_id).to.equal(`eq.${user.id}`);
      const id = String(request.query.id).replace(/^eq\./, '');
      expect(recorded.has(id)).to.equal(true);
      if (rejectRemoval) {
        rejectRemoval = false;
        request.reply({ statusCode: 403, body: { message: 'Removal unavailable' } });
        return;
      }
      recorded.delete(id);
      request.reply({ statusCode: 204 });
    }).as('deletePurchase');
    cy.intercept('POST', '**/rest/v1/rpc/record_microtransaction', (request) => {
      const { purchase_id, game_id, item_name, amount_minor, currency_code, purchased_on, purchase_quantity, purchase_category } = request.body;
      expect(game_id).to.equal('catalogue-game');
      recorded.set(purchase_id, {
        id: purchase_id,
        amount_minor,
        quantity: purchase_quantity,
        purchased_at: purchased_on,
        currencies: { code: currency_code, minor_unit: currency_code === 'JPY' ? 0 : 2 },
        products: { name: item_name, category_slug: purchase_category, games: { name: 'Genshin Impact' } },
      });
      if (!firstRequestId) {
        firstRequestId = purchase_id;
        request.reply({ statusCode: 400, body: { message: 'Save response unavailable' } });
      } else request.reply({ statusCode: 204 });
    }).as('savePurchase');

    cy.visit('/login');
    cy.get('[data-testid="email-input"]').type(user.email);
    cy.get('[data-testid="password-input"]').type('mock-password');
    cy.get('[data-testid="login-button"]').click();
    cy.location('pathname').should('eq', '/overview');
    cy.contains('No purchases yet.').should('be.visible');
    cy.visit('/game?name=Genshin%20Impact');
    cy.wait('@readGame');
    cy.get('[data-testid="offer-welkin-moon"]').within(() => {
      cy.contains('€4.99').should('be.visible');
      cy.contains('Daily rewards pass').should('be.visible');
      cy.contains('Log purchase').click();
    });
    cy.get('[data-testid="purchase-date"]').should('have.value', dateInput(new Date()));
    cy.get('[data-testid="purchase-price"]').should('have.value', '4.99');
    cy.get('[data-testid="purchase-quantity"]').should('have.value', '1');
    cy.get('@savePurchase.all').should('have.length', 0);
    cy.get('[data-testid="confirm-purchase"]').click();
    cy.wait('@savePurchase').its('request.body').should('include', {
      item_name: 'Blessing of the Welkin Moon', amount_minor: 499, currency_code: 'EUR',
      purchase_quantity: 1, purchase_category: 'daily_rewards_pass',
    });
    cy.contains('Could not save your purchase').should('be.visible');
    cy.get('[data-testid="confirm-purchase"]').click();
    cy.wait('@savePurchase').then(({ request }) => {
      expect(request.body.purchase_id).to.equal(firstRequestId);
    });
    cy.get('[data-testid="offer-welkin-moon"]').contains('Purchase logged').scrollIntoView().should('be.visible');
    cy.get('[data-testid="offer-genesis-crystals-60"]').scrollIntoView().within(() => {
      cy.contains('€0.99').should('be.visible');
      cy.contains('Log purchase').click();
    });
    cy.wait('@readCurrencies');
    cy.get('[data-testid="purchase-details-modal"]').contains(/^JPY$/).click();
    cy.get('[data-testid="purchase-price"]').should('have.value', '').type('500');
    cy.get('[data-testid="purchase-date"]').clear().type(dateInput(yesterday));
    cy.get('[data-testid="purchase-quantity"]').clear().type('2');
    cy.get('[data-testid="purchase-details-modal"]').contains(/¥1,000/);
    cy.get('[data-testid="confirm-purchase"]').click();
    cy.wait('@savePurchase').its('request.body').should('include', {
      item_name: '60 Genesis Crystals', amount_minor: 1000, currency_code: 'JPY', purchase_quantity: 2,
      purchase_category: 'virtual_currency',
      purchased_on: new Date(`${dateInput(yesterday)}T00:00:00`).toISOString(),
    });
    cy.contains('Your purchase history').parent().contains('60 Genesis Crystals').scrollIntoView().should('be.visible');

    cy.get('[data-testid="game-details"]:visible').parent().contains(/^Overview$/).click();
    cy.location('pathname').should('eq', '/overview');
    cy.contains('Conversion unavailable. Showing original currency totals.').should('be.visible');
    cy.contains('Last 30 days').parent().contains('€4.99').should('be.visible');
    cy.contains('Last 30 days').parent().contains(/¥1,000/).should('be.visible');
    cy.contains('Last 30 days').parent().contains(/^Try again$/).click();
    cy.contains('Last 30 days').parent().contains('€9.99').should('be.visible');
    cy.contains('button:visible', 'Blessing of the Welkin Moon').should('be.visible').and('contain', '€4.99');
    cy.contains('button:visible', '2 × 60 Genesis Crystals').should('be.visible').and('contain', '1,000 (€5.00)');
    cy.contains('button:visible', 'Blessing of the Welkin Moon').should('contain.text', 'Daily rewards pass');
    cy.contains('button:visible', '2 × 60 Genesis Crystals').should('contain.text', 'Virtual currency');
    cy.contains('Genshin Impact ›').should('be.visible');

    cy.contains('div:visible', /^Settings$/).click();
    cy.location('pathname').should('eq', '/settings');
    cy.location('search').should('equal', '');
    cy.get('[role="radiogroup"][aria-label="Preferred currency"]').within(() => {
      cy.contains('[role="radio"]', 'EUR').should('have.attr', 'aria-checked', 'true');
      cy.contains('[role="radio"]', 'JPY').click();
    });
    cy.wait('@updateCurrency');
    cy.reload();
    cy.get('[role="radiogroup"][aria-label="Preferred currency"]').contains('[role="radio"]', 'JPY')
      .should('have.attr', 'aria-checked', 'true');
    cy.contains('div:visible', /^Overview$/).click();
    cy.location('pathname').should('eq', '/overview');
    cy.contains('Last 30 days').parent().contains(/¥1,998/).should('be.visible');
    cy.contains('button:visible', 'Blessing of the Welkin Moon').should('contain.text', '€4.99 (JP¥998)');
    cy.contains('button:visible', '2 × 60 Genesis Crystals').should('not.contain.text', '(');
    cy.then(() => { ratesUnavailable = true; });
    cy.get('[role="tab"][aria-label="Statistics"]:visible').click();
    cy.location('pathname').should('eq', '/statistics');
    cy.contains('Conversion unavailable. Showing statistics by original currency.').should('be.visible');
    cy.get('[data-testid="monthly-spending-EUR"]').should('exist');
    cy.get('[data-testid="monthly-spending-JPY"]').should('exist');
    cy.contains('€4.99').should('exist');
    cy.contains(/¥1,000/).should('exist');
    cy.contains('button', /^Try again$/).click();
    cy.contains('Total spent').parent().contains(/¥1,998/).should('be.visible');
    cy.contains('Average purchase').parent().contains(/¥999/).should('be.visible');
    cy.get('[data-testid="monthly-spending-EUR"]').should('not.exist');
    const now = new Date();
    const monthFormat = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });
    const thisMonth = monthFormat.format(now);
    const nowTotal = thisMonth === monthFormat.format(yesterday) ? '1,998' : '998';
    const zeroMonth = monthFormat.format(new Date(now.getFullYear(), now.getMonth() - 2, 1));
    cy.get('[data-testid="monthly-spending-JPY"]').within(() => {
      cy.get('[role="radio"]').should('have.length', 12);
      cy.get(`[aria-label="${thisMonth}, JP¥${nowTotal}"]`).should('have.attr', 'aria-checked', 'true');
      cy.get(`[aria-label="${zeroMonth}, JP¥0"]`).click().should('have.attr', 'aria-checked', 'true');
    });
    cy.contains('Daily rewards pass').parent().contains(/¥998/).scrollIntoView().should('be.visible');
    cy.contains('Virtual currency').parent().contains(/¥1,000/).scrollIntoView().should('be.visible');
    cy.contains('Spending by game').parent().contains('Genshin Impact').should('exist');
    cy.get('[role="tab"][aria-label="Overview"]:visible').click();
    cy.location('pathname').should('eq', '/overview');
    cy.get('[aria-label="Remove Blessing of the Welkin Moon"]:visible').click();
    cy.get('[aria-label="Confirm removal of Blessing of the Welkin Moon"]:visible')
      .should('have.css', 'background-color', 'rgb(220, 38, 38)');
    cy.get('@deletePurchase.all').should('have.length', 0);
    cy.get('[aria-label="Confirm removal of Blessing of the Welkin Moon"]:visible').click();
    cy.wait('@deletePurchase');
    cy.contains('Could not remove the purchase.').should('be.visible');
    cy.contains('button:visible', 'Blessing of the Welkin Moon').should('be.visible');
    cy.get('[aria-label="Remove Blessing of the Welkin Moon"]:visible').click();
    cy.get('[aria-label="Confirm removal of Blessing of the Welkin Moon"]:visible').click();
    cy.wait('@deletePurchase');
    cy.contains('button:visible', 'Blessing of the Welkin Moon').should('not.exist');
    cy.contains('Last 30 days').parent().contains(/¥1,000/).should('be.visible');

    cy.contains('button:visible', '60 Genesis Crystals').click();
    cy.location('pathname').should('eq', '/game');
    cy.get('[data-testid="game-details"]:visible').within(() => {
      cy.contains('Publisher: Example publisher').should('be.visible');
      cy.contains('Your purchase history').parent().contains('60 Genesis Crystals').scrollIntoView().should('be.visible');
      cy.get('[aria-label="Remove 60 Genesis Crystals"]').click();
      cy.get('[aria-label="Confirm removal of 60 Genesis Crystals"]').click();
      cy.wait('@deletePurchase');
      cy.contains('You haven’t recorded any microtransactions for this game.').should('be.visible');
    });
    cy.get('[data-testid="game-details"]:visible').parent().contains(/^Overview$/).click();
    cy.contains('No purchases yet.').should('be.visible');

    cy.then(() => {
      for (let index = 1; index <= 6; index++) {
        const id = `older-${index}`;
        recorded.set(id, {
          id,
          amount_minor: 500,
          quantity: 1,
          purchased_at: new Date(Date.now() - (40 + index) * 24 * 60 * 60 * 1000).toISOString(),
          currencies: { code: 'JPY', minor_unit: 0 },
          products: { name: `Older purchase ${index}`, category_slug: 'virtual_currency', games: { name: 'Genshin Impact' } },
        });
      }
    });
    cy.reload();
    cy.get('[aria-label^="Remove Older purchase"]').should('have.length', 5);
    cy.contains('Older purchase 1').should('be.visible');
    cy.contains('Older purchase 6').should('not.exist');
    cy.contains('Last 30 days').parent().contains(/^0$/).should('be.visible');
    cy.get('[role="tab"][aria-label="History"]:visible').click();
    cy.location('pathname').should('eq', '/history');
    cy.get('[role="tab"][aria-label="History"]:visible').should('have.attr', 'aria-selected', 'true');
    cy.get('[data-testid="history-purchases"]').within(() => {
      cy.contains('Purchase history').should('be.visible');
      cy.get('[aria-label^="Remove Older purchase"]').should('have.length', 6);
      cy.contains('button', 'Older purchase 6').scrollIntoView().click();
    });
    cy.location('pathname').should('eq', '/game');
    cy.location('search').should('not.include', '__EXPO_ROUTER_key');
    cy.contains('Back to History').click();
    cy.location('pathname').should('eq', '/history');
    cy.get('[role="tab"][aria-label="Overview"]:visible').click();
    cy.location('pathname').should('eq', '/overview');
    cy.contains('Older purchase 6').should('not.exist');
    cy.get('[aria-label="Remove Older purchase 1"]').click();
    cy.get('[aria-label="Confirm removal of Older purchase 1"]').click();
    cy.wait('@deletePurchase');
    cy.contains('Older purchase 1').should('not.exist');
    cy.get('[aria-label^="Remove Older purchase"]').should('have.length', 5);
    cy.contains('Older purchase 6').should('exist');
    cy.get('[role="tab"][aria-label="Statistics"]:visible').click();
    cy.contains('Total spent').parent().contains(/¥2,500/).should('be.visible');

    const olderMonth = new Date(now.getFullYear(), now.getMonth() - 14, 15);
    cy.then(() => {
      recorded.set('previous-year-purchase', {
        id: 'previous-year-purchase',
        amount_minor: 750,
        quantity: 1,
        purchased_at: olderMonth.toISOString(),
        currencies: { code: 'JPY', minor_unit: 0 },
        products: { name: 'Previous year purchase', category_slug: 'virtual_currency', games: { name: 'Genshin Impact' } },
      });
    });
    cy.viewport(390, 844);
    cy.reload();
    cy.get('[data-testid="monthly-spending-JPY"]').within(() => {
      cy.get('[aria-label="Earlier months"]').click();
      cy.get(`[aria-label="${monthFormat.format(olderMonth)}, JP¥750"]`).click().should('have.attr', 'aria-checked', 'true');
      cy.get('[aria-label="Later months"]').click();
      cy.get(`[aria-label="${thisMonth}, JP¥0"]`).should('have.attr', 'aria-checked', 'true');
    });

    cy.then(() => {
      recorded.set('current-month-purchase', {
        id: 'current-month-purchase',
        amount_minor: 500,
        quantity: 1,
        purchased_at: now.toISOString(),
        currencies: { code: 'JPY', minor_unit: 0 },
        products: { name: 'Current month purchase', category_slug: 'virtual_currency', games: { name: 'Genshin Impact' } },
      });
    });
    cy.visit('/history');
    const currentMonthHeading = new Intl.DateTimeFormat('en', { month: 'long' }).format(now);
    cy.get('[data-testid="history-purchases"]').within(() => {
      cy.get('[data-testid="history-month"]').first().should('have.text', currentMonthHeading);
      cy.contains('Current month purchase').should('exist');
    });
    cy.get('[data-testid="history-purchases"]').scrollTo('bottom', { ensureScrollable: false });
    cy.get('[data-testid="history-purchases"]').within(() => {
      cy.get('[data-testid="history-month"]').last().should('have.text', monthFormat.format(olderMonth));
      cy.contains('Previous year purchase').should('exist');
    });
  });

  it('opens and closes the mobile menu with swipes and buttons', () => {
    cy.viewport(390, 844);
    cy.visit('/game?name=Genshin%20Impact');
    cy.wait('@readGame');
    const openButton = '[aria-label="Open navigation menu"]';
    const closeButton = '[aria-label="Close navigation menu"]';
    cy.get(openButton).should('be.visible');

    function touch(selector: string, event: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel', x: number, y: number) {
      cy.get(selector).first().then(([$target]) => {
        const browser = $target.ownerDocument.defaultView as Window & typeof globalThis;
        const finger = new browser.Touch({ identifier: 1, target: $target, pageX: x, pageY: y });
        $target.dispatchEvent(new browser.TouchEvent(event, {
          bubbles: true,
          touches: event === 'touchstart' || event === 'touchmove' ? [finger] : [],
          changedTouches: [finger],
        }));
      });
    }

    const gameDetails = '[data-testid="game-details"]';
    const panel = '[data-testid="mobile-menu-panel"]';
    const expectPanelX = (x: number) => cy.get(panel).should(([$panel]) => {
      expect($panel.getBoundingClientRect().left).to.be.closeTo(x, 1);
    });

    touch(gameDetails, 'touchstart', 35, 200);
    touch(gameDetails, 'touchmove', 45, 320);
    touch(gameDetails, 'touchend', 45, 320);
    cy.get(panel).should('not.exist');
    touch(gameDetails, 'touchstart', 100, 200);
    touch(gameDetails, 'touchmove', 210, 205);
    touch(gameDetails, 'touchend', 210, 205);
    cy.get(panel).should('not.exist');

    touch(gameDetails, 'touchstart', 55, 200);
    touch(gameDetails, 'touchmove', 155, 210);
    expectPanelX(-220);
    touch(gameDetails, 'touchmove', 85, 210);
    expectPanelX(-290);
    touch(gameDetails, 'touchend', 85, 210);
    cy.get(panel).should('not.exist');

    touch(gameDetails, 'touchstart', 55, 200);
    touch(gameDetails, 'touchmove', 105, 210);
    expectPanelX(-270);
    touch(gameDetails, 'touchend', 55, 200);
    expectPanelX(0);

    touch(panel, 'touchstart', 240, 200);
    touch(panel, 'touchmove', 190, 210);
    expectPanelX(-50);
    touch(panel, 'touchend', 190, 210);
    cy.get(panel).contains('[role="button"]', /^Settings$/).then(([$button]) => $button.click());
    cy.location('pathname').should('eq', '/game');
    expectPanelX(0);

    touch(panel, 'touchstart', 240, 200);
    touch(panel, 'touchmove', 105, 210);
    expectPanelX(-135);
    touch(panel, 'touchend', 105, 210);
    cy.get(panel).should('not.exist');
    cy.location('pathname').should('eq', '/game');
    cy.get(openButton).click();
    expectPanelX(0);
    cy.get(panel).find(closeButton).click();
    cy.get(panel).should('not.exist');

    touch(gameDetails, 'touchstart', 55, 200);
    touch(gameDetails, 'touchmove', 105, 210);
    expectPanelX(-270);
    touch(gameDetails, 'touchcancel', 105, 210);
    expectPanelX(0);
    touch(panel, 'touchstart', 180, 260);
    touch(panel, 'touchend', 180, 260);
    cy.get(panel).contains('[role="button"]', /^Settings$/).click();
    cy.location('pathname').should('eq', '/settings');
  });

  it('lets guests browse all nine cards on mobile and prompts them to log in to track one', () => {
    cy.viewport(390, 844);
    cy.visit('/game?name=Genshin%20Impact&__EXPO_ROUTER_key=legacy');
    cy.wait('@readGame');
    cy.location('search').should((search) => {
      const params = new URLSearchParams(search);
      expect(params.has('__EXPO_ROUTER_key')).to.equal(false);
      expect(params.get('name')).to.equal('Genshin Impact');
    });
    cy.get('[data-testid^="offer-"]').should('have.length', 9);
    cy.contains('Your purchase history').should('not.exist');
    cy.get('[data-testid="offer-genesis-crystals-6480"]').scrollIntoView().within(() => {
      cy.contains('€99.99').should('be.visible');
      cy.contains('Log in to track').click();
    });
    cy.location('pathname').should('eq', '/login');
  });

  it('opens Apex from the filtered Games page and shows the six Apex Coins packs', () => {
    cy.intercept('GET', /\/rest\/v1\/games\?/, [{
      id: 'catalogue-game',
      name: 'Apex Legends',
      cover_image_path: null,
      game_genres: [{ genres: { name: 'Shooter' } }],
      game_companies: [{ role: 'publisher', is_primary: true, companies: { name: 'Electronic Arts' } }],
    }]).as('readApex');
    cy.visit('/games');
    cy.wait('@readApex');
    cy.get('[aria-label="Search games"]').type('Apex');
    cy.contains('a', 'Apex Legends')
      .should('have.css', 'flex-basis', '260px')
      .and('have.css', 'border-radius', '18px');
    cy.contains('a', 'Apex Legends').click();
    cy.wait('@readApex');
    cy.location('pathname').should('eq', '/game');
    cy.contains('Publisher: Electronic Arts').should('be.visible');
    cy.get('[data-testid^="offer-apex-coins-"]').should('have.length', 6);
    cy.get('[data-testid="offer-apex-coins-12500"]').scrollIntoView()
      .should('contain.text', '12,500 Apex Coins').and('contain.text', '€99.99').and('not.contain.text', 'web bonus');
    cy.get('[data-testid="offer-apex-coins-500"]')
      .should('contain.text', '€4.99').and('not.contain.text', 'web bonus');
    cy.contains('Back to Games').click();
    cy.location('pathname').should('eq', '/games');
    cy.get('[aria-label="Search games"]:visible').should('have.value', 'Apex');
  });
});
