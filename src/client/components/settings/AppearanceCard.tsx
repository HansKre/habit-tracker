import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTheme } from '@/lib/theme';
import { isThemeMode, type ThemeMode } from '@/state/theme';
import { SettingsCard } from './SettingsCard';

const THEME_OPTIONS: ReadonlyArray<{ value: ThemeMode; label: string; icon: LucideIcon }> = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Hell', icon: Sun },
  { value: 'dark', label: 'Dunkel', icon: Moon },
];

export function AppearanceCard() {
  const { theme, setTheme } = useTheme();
  return (
    <SettingsCard
      testId="appearance-card"
      title="Erscheinungsbild"
      description="Wähle zwischen hellem, dunklem oder System-Design."
    >
      <Tabs
        value={theme}
        onValueChange={(value) => {
          if (isThemeMode(value)) {
            setTheme(value);
          }
        }}
      >
        <TabsList className="grid w-full max-w-sm grid-cols-3">
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <TabsTrigger key={value} value={value}>
              <Icon className="h-4 w-4" />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </SettingsCard>
  );
}
