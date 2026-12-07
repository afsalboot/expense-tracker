import {
  Baby, Book, Briefcase, Car, Circle, Coffee, CreditCard, Dumbbell, Film, Fuel, Gamepad2, Gift,
  GraduationCap, HeartPulse, House, Landmark, Laptop, Music, PawPrint, PiggyBank, Plane, Receipt,
  Shirt, ShoppingBag, Smartphone, TrendingUp, Utensils, Wallet, Wifi, ArrowLeftRight, Banknote,
} from "lucide-react";
import { cn } from "cn";

export const CATEGORY_ICONS = {
  utensils: Utensils,
  car: Car,
  "shopping-bag": ShoppingBag,
  receipt: Receipt,
  home: House,
  "heart-pulse": HeartPulse,
  film: Film,
  "graduation-cap": GraduationCap,
  circle: Circle,
  briefcase: Briefcase,
  laptop: Laptop,
  "trending-up": TrendingUp,
  gift: Gift,
  plane: Plane,
  coffee: Coffee,
  smartphone: Smartphone,
  wifi: Wifi,
  dumbbell: Dumbbell,
  "paw-print": PawPrint,
  baby: Baby,
  fuel: Fuel,
  shirt: Shirt,
  gamepad: Gamepad2,
  music: Music,
  book: Book,
  landmark: Landmark,
  "credit-card": CreditCard,
  wallet: Wallet,
  "piggy-bank": PiggyBank,
  banknote: Banknote,
};

export const ICON_NAMES = Object.keys(CATEGORY_ICONS);

/** Colored rounded icon chip for a category (or a transfer when no category). */
export function CategoryIcon({ icon, color = "#64748b", transfer = false, size = "md", className }) {
  const Icon = transfer ? ArrowLeftRight : (CATEGORY_ICONS[icon] ?? Circle);
  const box = size === "sm" ? "size-7" : size === "lg" ? "size-11" : "size-9";
  const iconSize = size === "sm" ? 14 : size === "lg" ? 20 : 16;
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-lg", box, className)}
      style={{ backgroundColor: `${transfer ? "#64748b" : color}1f`, color: transfer ? "#64748b" : color }}
    >
      <Icon size={iconSize} />
    </span>
  );
}
