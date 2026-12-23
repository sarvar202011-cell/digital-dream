import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeValue {
  mode: ThemeMode;
  /** Amalda qoʻllanayotgan mavzu. */
  resolved: 'light' | 'dark';
  setMode: (m: ThemeMode) => void;
}

const KEY = 'kursxona.theme';
const ThemeContext = createContext<ThemeValue>({ mode: 'system', resolved: 'light', setMode: () => {} });

const media = () => window.matchMedia('(prefers-color-scheme: dark)');

function readMode(): ThemeMode {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
  } catch {
    /* localStorage mavjud emas */
  }
  return 'system';
}

/** Kunduzgi / tungi rejim: tanlov saqlanadi, "system" — qurilma sozlamasiga ergashadi. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(readMode);
  const [systemDark, setSystemDark] = useState(() => media().matches);

  useEffect(() => {
    const m = media();
    const onChange = () => setSystemDark(m.matches);
    m.addEventListener('change', onChange);
    return () => m.removeEventListener('change', onChange);
  }, []);

  const resolved: 'light' | 'dark' = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

  // Klass render vaqtida qoʻyiladi — bolalar (masalan, diagramma) CSS ranglarini darhol yangi mavzudan oʻqiydi
  document.documentElement.classList.toggle('dark', resolved === 'dark');

  const value = useMemo<ThemeValue>(
    () => ({
      mode,
      resolved,
      setMode: (m) => {
        setModeState(m);
        try {
          localStorage.setItem(KEY, m);
        } catch {
          /* saqlab boʻlmadi */
        }
      },
    }),
    [mode, resolved],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = (): ThemeValue => useContext(ThemeContext);

/** CSS oʻzgaruvchisining joriy qiymati (diagramma kabi CSS oʻqimaydigan joylar uchun). */
export function cssVar(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}
