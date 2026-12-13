import { RadioBrowserDirectoryCard } from '../plugin-store/radio-category/RadioBrowserDirectoryCard';
import { ConfigureDialogHost } from '../plugin-store/shared';

export function RadioBrowseDialog({ onClose }: { onClose: () => void }) {
  return (
    <ConfigureDialogHost.Provider value={{ onClose }}>
      <RadioBrowserDirectoryCard />
    </ConfigureDialogHost.Provider>
  );
}
