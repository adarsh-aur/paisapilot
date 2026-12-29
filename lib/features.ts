export const FEATURES = {
  funds: true,
  fd: true,
  bridge: true,
  ipo: true,
  stocks: true,
} as const;

export const hasExplore = () =>
  FEATURES.funds || FEATURES.fd || FEATURES.ipo || FEATURES.stocks;
