import {
  ArrowLeftRight,
  BadgeIndianRupee,
  Building2,
  Car,
  Film,
  GraduationCap,
  HeartPulse,
  HelpCircle,
  Home,
  Landmark,
  Plane,
  Repeat,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Utensils,
  Zap,
} from "lucide-react";
import type { Category } from "@/lib/categories";

const META: Record<
  Category,
  { icon: typeof Utensils; bg: string; fg: string; label: string }
> = {
  food: { icon: Utensils, bg: "bg-orange-100", fg: "text-orange-700", label: "Food & dining" },
  groceries: { icon: ShoppingCart, bg: "bg-emerald-100", fg: "text-emerald-700", label: "Groceries" },
  transport: { icon: Car, bg: "bg-sky-100", fg: "text-sky-700", label: "Transport" },
  shopping: { icon: ShoppingBag, bg: "bg-rose-100", fg: "text-rose-700", label: "Shopping" },
  entertainment: { icon: Film, bg: "bg-purple-100", fg: "text-purple-700", label: "Entertainment" },
  health: { icon: HeartPulse, bg: "bg-red-100", fg: "text-red-700", label: "Health" },
  education: { icon: GraduationCap, bg: "bg-indigo-100", fg: "text-indigo-700", label: "Education" },
  housing: { icon: Home, bg: "bg-amber-100", fg: "text-amber-800", label: "Housing" },
  utilities: { icon: Zap, bg: "bg-yellow-100", fg: "text-yellow-800", label: "Utilities" },
  subscriptions: { icon: Repeat, bg: "bg-violet-100", fg: "text-violet-700", label: "Subscriptions" },
  travel: { icon: Plane, bg: "bg-cyan-100", fg: "text-cyan-700", label: "Travel" },
  investments: { icon: TrendingUp, bg: "bg-teal-100", fg: "text-teal-800", label: "Investments" },
  loans: { icon: Landmark, bg: "bg-stone-200", fg: "text-stone-700", label: "Loans & EMI" },
  income: { icon: BadgeIndianRupee, bg: "bg-emerald-100", fg: "text-emerald-800", label: "Income" },
  transfers: { icon: ArrowLeftRight, bg: "bg-slate-200", fg: "text-slate-700", label: "Transfers" },
  bank_charges: { icon: Building2, bg: "bg-orange-100", fg: "text-orange-800", label: "Bank charges" },
  refund: { icon: RotateCcw, bg: "bg-teal-100", fg: "text-teal-700", label: "Refund" },
  other: { icon: HelpCircle, bg: "bg-stone-200", fg: "text-stone-600", label: "Other" },
};

export function CategoryIcon({
  category,
  size = "md",
}: {
  category: Category;
  size?: "sm" | "md";
}) {
  const m = META[category] ?? META.other;
  const Icon = m.icon;
  const box = size === "sm" ? "h-8 w-8 rounded-lg" : "h-10 w-10 rounded-xl";
  const ico = size === "sm" ? "h-4 w-4" : "h-4.5 w-4.5";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${box} ${m.bg} ${m.fg}`}
      aria-hidden="true"
    >
      <Icon className={ico} />
    </span>
  );
}
