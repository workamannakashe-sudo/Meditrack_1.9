import {useEffect, useState} from 'react';
import {Volume2, Square} from 'lucide-react';
import {getSpeechLang, I18N} from '../lib/i18n';
import {useAppStore} from '../store/useAppStore';

export function ReadAloudButton({text}: {text: string}) {
  const lang = useAppStore((s) => s.prefs.language);
  const pushToast = useAppStore((s) => s.pushToast);
  const [speaking, setSpeaking] = useState(false);
  const t = I18N[lang];

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggle = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      pushToast('Read aloud is not supported in this browser.', 'warning');
      return;
    }

    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    const targetLocale = getSpeechLang(lang);
    const voices = window.speechSynthesis.getVoices();
    const prefix = targetLocale.split('-')[0];
    const matchingVoice = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));

    if (voices.length > 0 && !matchingVoice && lang !== 'en') {
      pushToast(
        `No ${lang === 'hi' ? 'Hindi' : 'Marathi'} voice is installed on this device; reading with the default voice.`,
        'warning',
      );
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = targetLocale;
    if (matchingVoice) utterance.voice = matchingVoice;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={speaking ? t.common.stopReading : t.common.readAloud}
      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-2.5 text-xs font-medium text-[var(--mt-fg)] transition-colors hover:border-[#0F8B8D] whitespace-nowrap shrink-0"
    >
      {speaking ? (
        <>
          <Square className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.common.stopReading}</span>
        </>
      ) : (
        <>
          <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.common.readAloud}</span>
        </>
      )}
    </button>
  );
}
