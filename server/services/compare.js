// A route is suggested only when it is low risk and the other is not.
export function suggestRoute([first, second]) {
  const low = [first, second].filter((route) => route.risk.level === 'low');

  if (low.length === 1) {
    return {
      routeId: low[0]._id,
      message: `${low[0].name} has fewer reported concerns right now. This does not guarantee it is safe.`,
    };
  }

  let message =
    'There is not enough recent information to compare these routes reliably.';
  if (low.length === 2) {
    message = 'Both routes have low reported risk, so neither is suggested over the other.';
  } else if (first.risk.level === 'high' && second.risk.level === 'high') {
    message = 'Both routes have active or disputed hazards, so neither is suggested.';
  }
  return { routeId: null, message };
}
