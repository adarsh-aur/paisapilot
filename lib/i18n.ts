export type Lang = "en-IN" | "bn-IN" | "hi-IN";

export const LANG_OPTIONS: { code: Lang; short: string; label: string }[] = [
  { code: "en-IN", short: "EN", label: "English" },
  { code: "bn-IN", short: "বাংলা", label: "বাংলা" },
  { code: "hi-IN", short: "हिन्दी", label: "हिन्दी" },
];

type Dict = {
  brand: string;
  navXray: string;
  navMoney: string;
  navExplore: string;
  navBridge: string;
  navAsk: string;
  navPrivacy: string;
  landingHeadline: string;
  landingPitch: string;
  trySample: string;
  uploadStatement: string;
  disclosure: string;
  educationNote: string;
  healthMissingBoth: string;
  healthMissingSarvam: string;
  healthMissingDb: string;
  xrayTitle: string;
  xraySubtitle: string;
  moneyTitle: string;
  moneySubtitle: string;
  askTitle: string;
  askSubtitle: string;
  privacyTitle: string;
  privacySubtitle: string;
  phaseNote: string;
};

const EN: Dict = {
  brand: "PaisaPilot",
  navXray: "X-Ray",
  navMoney: "Money",
  navExplore: "Explore",
  navBridge: "Bridge",
  navAsk: "Ask",
  navPrivacy: "Privacy",
  landingHeadline: "See where your money really goes.",
  landingPitch: "X-ray any money document, check every rupee, and ask about it in Bengali, Hindi or English.",
  trySample: "Try sample data",
  uploadStatement: "Upload statement",
  disclosure: "Your file is sent to Sarvam AI to be read. PaisaPilot does not keep the file. Extracted transactions are stored in your private account.",
  educationNote: "Educational tool, not financial advice.",
  healthMissingBoth: "Sample data mode: Sarvam AI and the database are not connected in this environment yet.",
  healthMissingSarvam: "AI reading, voice, and chat are not connected yet. Sample data and statement checks still work.",
  healthMissingDb: "The database is not connected yet. Sample data runs in your browser without saving.",
  xrayTitle: "Statement X-Ray",
  xraySubtitle: "Upload a PDF, PNG, JPG, or CSV statement to check every rupee row by row.",
  moneyTitle: "Money Overview",
  moneySubtitle: "Track income, spending, surplus, category totals, and savings scenarios.",
  askTitle: "Ask PaisaPilot",
  askSubtitle: "Ask questions about your statement in Bengali, Hindi, or English by text or voice.",
  privacyTitle: "Privacy & Data",
  privacySubtitle: "See what is stored where, and delete all your data at any time.",
  phaseNote: "App shell ready. Full interactive workflow arrives in the next build phase.",
};

const BN: Partial<Dict> = {
  navXray: "এক্স-রে",
  navMoney: "টাকা",
  navExplore: "দেখুন",
  navBridge: "ব্রিজ",
  navAsk: "জিজ্ঞাসা",
  navPrivacy: "গোপনীয়তা",
  landingHeadline: "আপনার টাকা আসলে কোথায় যাচ্ছে দেখুন।",
  landingPitch: "যেকোনো আর্থিক নথি এক্স-রে করুন, প্রতিটি টাকা মিলিয়ে দেখুন, আর বাংলা, হিন্দি বা ইংরেজিতে প্রশ্ন করুন।",
  trySample: "নমুনা ডেটা দেখুন",
  uploadStatement: "স্টেটমেন্ট আপলোড করুন",
  disclosure: "পড়ার জন্য আপনার ফাইল Sarvam AI-তে পাঠানো হয়। PaisaPilot ফাইলটি রাখে না। বের করা লেনদেন আপনার ব্যক্তিগত অ্যাকাউন্টে থাকে।",
  educationNote: "এটি শিক্ষামূলক টুল, আর্থিক পরামর্শ নয়।",
  xrayTitle: "স্টেটমেন্ট এক্স-রে",
  moneyTitle: "টাকার হিসাব",
  askTitle: "PaisaPilot-কে জিজ্ঞাসা করুন",
  privacyTitle: "গোপনীয়তা ও ডেটা",
};

const HI: Partial<Dict> = {
  navXray: "एक्स-रे",
  navMoney: "पैसे",
  navExplore: "देखें",
  navBridge: "ब्रिज",
  navAsk: "पूछें",
  navPrivacy: "गोपनीयता",
  landingHeadline: "देखें आपका पैसा असल में कहाँ जाता है।",
  landingPitch: "किसी भी वित्तीय दस्तावेज़ का एक्स-रे करें, हर रुपया जाँचें, और बांग्ला, हिन्दी या अंग्रेज़ी में पूछें।",
  trySample: "नमूना डेटा देखें",
  uploadStatement: "स्टेटमेंट अपलोड करें",
  disclosure: "पढ़ने के लिए आपकी फ़ाइल Sarvam AI को भेजी जाती है। PaisaPilot फ़ाइल नहीं रखता। निकाले गए लेनदेन आपके निजी खाते में रहते हैं।",
  educationNote: "यह शैक्षिक टूल है, वित्तीय सलाह नहीं।",
  xrayTitle: "स्टेटमेंट एक्स-रे",
  moneyTitle: "पैसों का हिसाब",
  askTitle: "PaisaPilot से पूछें",
  privacyTitle: "गोपनीयता और डेटा",
};

const DICTS: Record<Lang, Partial<Dict>> = {
  "en-IN": EN,
  "bn-IN": BN,
  "hi-IN": HI,
};

export function t(lang: Lang, key: keyof Dict): string {
  return DICTS[lang]?.[key] ?? EN[key];
}
