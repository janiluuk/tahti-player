import { choiceToUiLocale, useLanguageStore } from '../stores/languageStore';
import { currentLocale } from './locale';

/** The language a new account starts in: the visitor's pick, or Finnish
 * when the app is showing Finnish on its own; otherwise it keeps following
 * the browser. */
export function signUpUiLocale(): 'en' | 'fi' | null {
  const { choice } = useLanguageStore.getState();
  if (choice !== 'auto') {
    return choiceToUiLocale(choice);
  }
  return currentLocale() === 'fi_FI' ? 'fi' : null;
}
