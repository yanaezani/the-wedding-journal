import {
  Activity,
  Bell,
  CalendarDays,
  CheckSquare,
  FileText,
  Gift,
  Home,
  Images,
  type LucideIcon,
  MailCheck,
  Settings,
  Store,
  Users,
  Wallet,
  CalendarHeart,
} from 'lucide-react';

export interface NavigationItem {
  label: string;
  path: string;
  icon: LucideIcon;
  /** Modules are switched on as each roadmap phase ships, so no nav item leads to an empty page. */
  available: boolean;
  /** Shown in the mobile bottom bar (max 5). */
  primaryOnMobile: boolean;
  /** Shorter label for the mobile bottom bar. */
  shortLabel?: string;
}

export const PRIVATE_NAVIGATION: readonly NavigationItem[] = [
  { label: 'Overview', path: '/app', icon: Home, available: true, primaryOnMobile: true },
  {
    label: 'Wedding Timeline',
    path: '/app/timeline',
    icon: CalendarHeart,
    available: true,
    primaryOnMobile: true,
    shortLabel: 'Timeline',
  },
  {
    label: 'Budget & Savings',
    path: '/app/budget',
    icon: Wallet,
    available: true,
    primaryOnMobile: true,
    shortLabel: 'Budget',
  },
  { label: 'Guests', path: '/app/guests', icon: Users, available: true, primaryOnMobile: true },
  { label: 'Checklist', path: '/app/checklist', icon: CheckSquare, available: false, primaryOnMobile: true },
  { label: 'Inspiration', path: '/app/inspiration', icon: Images, available: false, primaryOnMobile: false },
  { label: 'Vendors', path: '/app/vendors', icon: Store, available: false, primaryOnMobile: false },
  { label: 'Documents', path: '/app/documents', icon: FileText, available: false, primaryOnMobile: false },
  { label: 'Gift Registry', path: '/app/registry', icon: Gift, available: false, primaryOnMobile: false },
  { label: 'RSVP', path: '/app/rsvp', icon: MailCheck, available: false, primaryOnMobile: false },
  { label: 'Calendar', path: '/app/calendar', icon: CalendarDays, available: false, primaryOnMobile: false },
  { label: 'Activity', path: '/app/activity', icon: Activity, available: false, primaryOnMobile: false },
  {
    label: 'Notifications',
    path: '/app/notifications',
    icon: Bell,
    available: false,
    primaryOnMobile: false,
  },
  { label: 'Settings', path: '/app/settings', icon: Settings, available: true, primaryOnMobile: true },
];

export const AVAILABLE_NAVIGATION = PRIVATE_NAVIGATION.filter((item) => item.available);
export const MOBILE_NAVIGATION = AVAILABLE_NAVIGATION.filter((item) => item.primaryOnMobile).slice(0, 5);
