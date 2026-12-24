/** Shows three cards at random and hides the rest. It is written into the page as text: it cannot use anything from outside. */
export function showThree(cards: { hidden: boolean }[], random = Math.random) {
  const left = [...cards];
  const chosen = Array.from(
    { length: Math.min(3, cards.length) },
    () => left.splice(Math.floor(random() * left.length), 1)[0],
  );
  for (const card of cards) card.hidden = !chosen.includes(card);
}
