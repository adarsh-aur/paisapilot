export const FEATURES = {
  funds: false,
  fd: false,
  bridge: false,
  ipo: false,
  stocks: false,
} as const;

export const hasExplore = () =>
  FEATURES.funds || FEATURES.fd || FEATURES.ipo || FEATURES.stocks;
