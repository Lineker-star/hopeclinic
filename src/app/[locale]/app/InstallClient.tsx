'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, CheckCircle, Share, PlusSquare, Smartphone } from 'lucide-react';
import type { AppLang, AppStrings } from '@/lib/app-i18n';
import { useInstallPrompt } from '@/components/app/AppShell';
import { isIos, isStandalone } from '@/lib/push-client';
import { useAndroidApp } from '@/hooks/useSiteSettings';
import { PlayBadge, AndroidApkButton } from '@/components/app/InstallAppButton';

/** The install button: native prompt where the browser offers one, Safari steps on iPhone. */
export default function InstallClient({ lang, t }: { lang: AppLang; t: AppStrings }) {
  const lp = lang === 'fr' ? '/fr' : '';
  const { canPrompt, prompt } = useInstallPrompt();
  const [env, setEnv] = useState<{ ios: boolean; standalone: boolean; installed: boolean } | null>(null);
  const [done, setDone] = useState(false);
  const { play_url } = useAndroidApp();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser detection after mount
    setEnv({ ios: isIos(), standalone: isStandalone(), installed: localStorage.getItem('hc_installed') === '1' });
  }, []);

  if (!env) return <div className="h-14" />;
  if (env.standalone) {
    return <Link href={lp || '/'} className="inline-flex items-center gap-2 bg-white text-brand-ink px-6 py-3.5 rounded-2xl font-bold shadow-xl"><Smartphone className="w-5 h-5" /> {t.openApp}</Link>;
  }
  if (done) {
    return <p className="inline-flex items-center gap-2 bg-white text-emerald-800 px-5 py-3 rounded-2xl font-bold"><CheckCircle className="w-5 h-5" /> {t.installDone}</p>;
  }
  if (env.ios) {
    return (
      <div className="inline-flex flex-col gap-2 bg-brand-blue-700 border border-white/30 rounded-2xl p-4 text-left text-sm max-w-sm">
        <p className="font-bold">{t.installIos}</p>
        <p className="flex items-center gap-2"><Share className="w-4 h-4 text-brand-yellow-400" /> {t.installIosSteps[1]}</p>
        <p className="flex items-center gap-2"><PlusSquare className="w-4 h-4 text-brand-yellow-400" /> {t.installIosSteps[2]}</p>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3">
    {play_url && <PlayBadge href={play_url} label={t.googlePlay} top={t.googlePlayTop} />}
    <AndroidApkButton />
    <button type="button" disabled={!canPrompt} onClick={async () => setDone(await prompt())}
      className="inline-flex items-center gap-2 bg-brand-yellow-400 text-brand-ink px-6 py-3.5 rounded-2xl font-bold shadow-xl hover:brightness-105 active:scale-95 transition disabled:opacity-60 disabled:cursor-not-allowed"
      title={canPrompt ? undefined : t.installAndroidSteps[1]}>
      <Download className="w-5 h-5" /> {t.installBtn}
    </button>
    {env.installed && <p className="basis-full text-sm text-brand-blue-50 inline-flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-brand-yellow-300" /> {t.installDone}</p>}
    <p className="basis-full text-xs text-brand-blue-50 max-w-md">{t.apkHelp} {t.autoUpdate}</p>
    </div>
  );
}
