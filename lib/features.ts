export const FEATURES = {
  funds: true,
  fd: true,
  bridge: true,
  ipo: false,
  stocks: false,
} as const;

export const hasExplore = () =>
  FEATURES.funds || FEATURES.fd || FEATURES.ipo || FEATURES.stocks;
