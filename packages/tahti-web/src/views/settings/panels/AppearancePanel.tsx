import { AnimatedVisualsSetting } from './AnimatedVisualsSetting';
import { ThemesPanel } from './ThemesPanel';

export function AppearancePanel() {
  return (
    <div className="flex flex-col gap-6">
      <AnimatedVisualsSetting />
      <ThemesPanel />
    </div>
  );
}
