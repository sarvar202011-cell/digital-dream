/* =====================================================================
   Ikki til: oʻzbekcha (asosiy) va ruscha.
   Kalit — oʻzbekcha matnning oʻzi: t('Kursga yozilish') ruscha rejimda
   lugʻatdan (ru.ts) tarjimani oladi, topilmasa oʻzbekcha matn qoladi.
   O‘zgaruvchilar: t('{n} ta guruh', { n: 4 }).
   Ruscha koʻplik: lugʻatda {n|группа|группы|групп} koʻrinishida yoziladi.
   Til almashganda ilova qayta chiziladi, shuning uchun t() oddiy funksiya.
   ===================================================================== */
import { createContext, Fragment, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { RU } from './ru';

export type Lang = 'uz' | 'ru';

const KEY = 'kursxona.lang';

function readLang(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'uz' || v === 'ru') return v;
  } catch {
    /* localStorage mavjud emas */
  }
  return 'uz';
}

let current: Lang = readLang();

/** Joriy til (komponentdan tashqaridagi kod uchun). */
export const getLang = (): Lang => current;

/** Ruscha koʻplik shakli: 1 группа, 2 группы, 5 групп. */
function ruPlural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

type Vars = Record<string, string | number>;

/** Matnni joriy tilga oʻgiradi. */
export function t(text: string, vars?: Vars): string {
  let out = current === 'ru' ? (RU[text] ?? text) : text;
  if (vars) {
    out = out.replace(/\{(\w+)\|([^|}]*)\|([^|}]*)\|([^}]*)\}/g, (m, k: string, one: string, few: string, many: string) =>
      k in vars ? ruPlural(Number(vars[k]), one, few, many) : m,
    );
    out = out.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
  }
  return out;
}

/**
 * Matn ichiga JSX element qoʻyish uchun: tn('{name} raqamiga', { name: <b>…</b> }).
 * Tarjimadagi {kalit} oʻrniga element qoʻyiladi.
 */
export function tn(text: string, nodes: Record<string, ReactNode>): ReactNode[] {
  const out = current === 'ru' ? (RU[text] ?? text) : text;
  return out.split(/(\{\w+\})/).map((part, i) => {
    const m = /^\{(\w+)\}$/.exec(part);
    return m && m[1] in nodes ? <Fragment key={i}>{nodes[m[1]]}</Fragment> : part;
  });
}

interface LangValue {
  lang: Lang;
  setLang: (l: Lang) => void;
}

const LangContext = createContext<LangValue>({ lang: 'uz', setLang: () => {} });

/** Til holati. Til almashganda ichidagi hamma narsa yangi tilda qayta chiziladi. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(current);
  current = lang;

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<LangValue>(
    () => ({
      lang,
      setLang: (l) => {
        try {
          localStorage.setItem(KEY, l);
        } catch {
          /* saqlab boʻlmadi */
        }
        current = l;
        setLangState(l);
      },
    }),
    [lang],
  );

  return (
    <LangContext.Provider value={value}>
      <Fragment key={lang}>{children}</Fragment>
    </LangContext.Provider>
  );
}

export const useLang = (): LangValue => useContext(LangContext);
