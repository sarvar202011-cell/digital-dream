import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import { Theme } from '@astryxdesign/core/theme';
import { defaultThemeSlug, themes } from '../astryx-themes';
import { astryxUz } from '../i18n/astryxUz';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeValue {
  mode: ThemeMode;
  /** Amalda qoʻllanayotgan rejim. */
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

/**
 * Astryx ildizi: Neutral mavzu, kunduzgi/tungi rejim va oʻzbekcha tizim matnlari.
 * Rejim saqlanadi; "system" — qurilma sozlamasiga ergashadi.
 */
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

  return (
    <ThemeContext.Provider value={value}>
      <InternationalizationProvider locale="uz" messages={{ uz: astryxUz }}>
        <Theme theme={themes[defaultThemeSlug]} mode={mode}>
          {children}
        </Theme>
      </InternationalizationProvider>
    </ThemeContext.Provider>
  );
}

export const useTheme = (): ThemeValue => useContext(ThemeContext);

/**
 * Astryx rang tokenining joriy qiymati rgb() koʻrinishida (diagramma kabi CSS oʻzgaruvchisini
 * oʻqiy olmaydigan joylar uchun). Neutral mavzusi ranglari light-dark() bilan yozilgan, shuning
 * uchun qiymat yashirin sinov elementi orqali hisoblanadi — joriy rejimga mos rang qaytadi.
 * Mavzu rejimni layout effektda yangilaydi, shuning uchun buni useEffect ichida chaqiring.
 */
export function cssColor(name: string, fallback: string): string {
  const host = document.querySelector('#root [data-astryx-theme]') ?? document.body;
  const probe = document.createElement('span');
  probe.style.display = 'none';
  probe.style.color = `var(${name}, ${fallback})`;
  host.appendChild(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color || fallback;
}
