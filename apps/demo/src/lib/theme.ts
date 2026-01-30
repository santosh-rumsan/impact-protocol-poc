/**
 * Color themes for different services and apps
 */

export const themes = {
  registry: {
    name: 'Registry',
    primary: 'from-purple-500 to-indigo-600',
    bg: 'bg-purple-50 dark:bg-purple-950/20',
    border: 'border-purple-200 dark:border-purple-800',
    text: 'text-purple-900 dark:text-purple-100',
    badge: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/40 dark:text-purple-200 dark:border-purple-700',
    accent: 'bg-purple-600 hover:bg-purple-700',
    headerGradient: 'bg-gradient-to-r from-purple-500 to-indigo-600',
    cardHeader: 'border-l-4 border-l-purple-500',
  },
  sms: {
    name: 'SMS Service',
    primary: 'from-emerald-500 to-teal-600',
    bg: 'bg-emerald-50 dark:bg-emerald-950/20',
    border: 'border-emerald-200 dark:border-emerald-800',
    text: 'text-emerald-900 dark:text-emerald-100',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-700',
    accent: 'bg-emerald-600 hover:bg-emerald-700',
    headerGradient: 'bg-gradient-to-r from-emerald-500 to-teal-600',
    cardHeader: 'border-l-4 border-l-emerald-500',
  },
  ivr: {
    name: 'IVR Service',
    primary: 'from-blue-500 to-cyan-600',
    bg: 'bg-blue-50 dark:bg-blue-950/20',
    border: 'border-blue-200 dark:border-blue-800',
    text: 'text-blue-900 dark:text-blue-100',
    badge: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/40 dark:text-blue-200 dark:border-blue-700',
    accent: 'bg-blue-600 hover:bg-blue-700',
    headerGradient: 'bg-gradient-to-r from-blue-500 to-cyan-600',
    cardHeader: 'border-l-4 border-l-blue-500',
  },
  token: {
    name: 'Token Service',
    primary: 'from-amber-500 to-orange-600',
    bg: 'bg-amber-50 dark:bg-amber-950/20',
    border: 'border-amber-200 dark:border-amber-800',
    text: 'text-amber-900 dark:text-amber-100',
    badge: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-700',
    accent: 'bg-amber-600 hover:bg-amber-700',
    headerGradient: 'bg-gradient-to-r from-amber-500 to-orange-600',
    cardHeader: 'border-l-4 border-l-amber-500',
  },
  appOne: {
    name: 'App One',
    primary: 'from-rose-500 to-pink-600',
    bg: 'bg-rose-50 dark:bg-rose-950/20',
    border: 'border-rose-200 dark:border-rose-800',
    text: 'text-rose-900 dark:text-rose-100',
    badge: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-900/40 dark:text-rose-200 dark:border-rose-700',
    accent: 'bg-rose-600 hover:bg-rose-700',
    headerGradient: 'bg-gradient-to-r from-rose-500 to-pink-600',
    cardHeader: 'border-l-4 border-l-rose-500',
  },
  appTwo: {
    name: 'App Two',
    primary: 'from-violet-500 to-fuchsia-600',
    bg: 'bg-violet-50 dark:bg-violet-950/20',
    border: 'border-violet-200 dark:border-violet-800',
    text: 'text-violet-900 dark:text-violet-100',
    badge: 'bg-violet-100 text-violet-800 border-violet-300 dark:bg-violet-900/40 dark:text-violet-200 dark:border-violet-700',
    accent: 'bg-violet-600 hover:bg-violet-700',
    headerGradient: 'bg-gradient-to-r from-violet-500 to-fuchsia-600',
    cardHeader: 'border-l-4 border-l-violet-500',
  },
  dashboard: {
    name: 'Dashboard',
    primary: 'from-slate-500 to-gray-600',
    bg: 'bg-slate-50 dark:bg-slate-950/20',
    border: 'border-slate-200 dark:border-slate-800',
    text: 'text-slate-900 dark:text-slate-100',
    badge: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-900/40 dark:text-slate-200 dark:border-slate-700',
    accent: 'bg-slate-600 hover:bg-slate-700',
    headerGradient: 'bg-gradient-to-r from-slate-500 to-gray-600',
    cardHeader: 'border-l-4 border-l-slate-500',
  },
} as const

export type ThemeKey = keyof typeof themes

export function getTheme(key: ThemeKey) {
  return themes[key]
}
