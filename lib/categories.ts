export const CATEGORIES = {
  food: "Restaurants and food delivery", groceries: "Groceries", transport: "Cabs, fuel, metro",
  shopping: "Online and retail shopping", entertainment: "Movies, games, events", health: "Medical and pharmacy",
  education: "Fees, courses, books", housing: "Rent and maintenance", utilities: "Electricity, water, phone, internet",
  subscriptions: "Recurring digital services", travel: "Flights, trains, hotels", investments: "SIP, stocks, deposits",
  loans: "EMI and loan repayment", income: "Salary and other income", transfers: "Money moved between people or own accounts",
  bank_charges: "Bank fees and penalties", refund: "Money returned by a merchant", other: "Cannot tell",
} as const;
export type Category = keyof typeof CATEGORIES;

const RULES: [RegExp, Category][] = [
  [/REFUND|REVERSAL/i, "refund"],
  [/SWIGGY(?!.*INSTAMART)|ZOMATO|DOMINO|RESTAURANT|CAFE/i, "food"],
  [/INSTAMART|BLINKIT|ZEPTO|BIGBASKET|DMART|GROCER/i, "groceries"],
  [/UBER|OLA\b|RAPIDO|METRO|FUEL|PETROL/i, "transport"],
  [/AMAZON(?!.*PRIME)|FLIPKART|MYNTRA|AJIO/i, "shopping"],
  [/NETFLIX|SPOTIFY|HOTSTAR|PRIME|YOUTUBE|GOOGLE ?ONE/i, "subscriptions"],
  [/BOOKMYSHOW|PVR|INOX/i, "entertainment"],
  [/PHARM|APOLLO|HOSPITAL|CLINIC/i, "health"],
  [/RENT\b/i, "housing"],
  [/ELECTRIC|BESCOM|CESC|AIRTEL|JIO|BROADBAND/i, "utilities"],
  [/IRCTC|MAKEMYTRIP|INDIGO|HOTEL/i, "travel"],
  [/\bSIP\b|MUTUAL FUND|ZERODHA|GROWW/i, "investments"],
  [/\bEMI\b|LOAN/i, "loans"],
  [/CHARGE|\bFEE\b|PENALTY|MIN(IMUM)? BAL|GST ON/i, "bank_charges"],
  [/SALARY/i, "income"],
];
export const ruleCategory = (description: string, isCredit: boolean): Category | null => {
  if (isCredit) return /REFUND|REVERSAL/i.test(description) ? "refund" : /SALARY|INTEREST|INT\.PD/i.test(description) ? "income" : null;
  return RULES.find(([re, c]) => c !== "income" && c !== "refund" && re.test(description))?.[1] ?? null;
};
