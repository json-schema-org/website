describe('Upcoming Events recurrence', () => {
  it('skips excluded meetings and shows rescheduled meetings once', () => {
    cy.readFile('cypress/fixtures/calendar-recurrence.ics', 'utf8')
      .then((ics: string) =>
        cy.task<{ title: string; parsedStartDate: string }[]>(
          'expandCalendarFixture',
          { ics, now: '2026-12-12T12:00:00Z' },
        ),
      )
      .then((events) => {
        const actual = events.map(({ title, parsedStartDate }) => [
          title,
          parsedStartDate,
        ]);

        expect(actual).to.deep.equal([
          ['Community meeting', '2026-12-15 18:00:00'],
          ['Rescheduled community meeting', '2026-12-30 20:00:00'],
          ['Community meeting', '2027-01-05 18:00:00'],
        ]);
      });
  });
});
