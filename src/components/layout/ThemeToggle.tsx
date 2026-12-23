import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useTheme } from '../../context/ThemeContext';
import { t } from '@/i18n';

/** Kunduzgi / tungi rejim tugmasi. */
export function ThemeToggle() {
  const { resolved, setMode } = useTheme();
  const dark = resolved === 'dark';
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={dark ? t('Kunduzgi rejimga oʻtish') : t('Tungi rejimga oʻtish')}
          onClick={() => setMode(dark ? 'light' : 'dark')}
        >
          {dark ? <Sun /> : <Moon />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{dark ? t('Kunduzgi rejim') : t('Tungi rejim')}</TooltipContent>
    </Tooltip>
  );
}
