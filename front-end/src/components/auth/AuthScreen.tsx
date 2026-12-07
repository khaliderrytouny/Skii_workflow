import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button, FormField, inputCls } from '../ui/Primitives';

export const AuthScreen: React.FC = () => {
  const {
    wf,
    isDemoMode,
    backendOnline,
    backendInitialized,
    authChecking,
    theme,
    toggleTheme,
    setupCeo,
    login,
    initDemoWorkspace,
    importBackup,
    notify,
  } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isSetup = backendOnline ? backendInitialized === false : !wf;
  const minPwLen = backendOnline ? 8 : 12;
  const pwValid = password.length >= minPwLen && password.length <= 72;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSetup) {
        await setupCeo(name, email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur d’authentification.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFill = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('SkaiiDemo2026!');
  };

  return (
    <div className="relative flex min-h-screen w-full bg-[var(--bg-app)] text-[var(--text-primary)]">
      <button
        type="button"
        onClick={toggleTheme}
        title="Changer le thème"
        className="fixed top-5 right-5 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-sm transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
      >
        {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      {/* Editorial Left Panel */}
      <aside className="hidden w-[44%] flex-col justify-between bg-[#0e1015] p-12 text-[#fafafa] lg:flex">
        <div>
          <div className="flex items-center justify-between">
            <div>
              <div className="font-editorial text-2xl font-bold tracking-tight">
                skaii<span className="font-normal italic text-white/50">.service</span>
              </div>
              <div className="mt-1 text-[10px] font-semibold tracking-[0.22em] text-white/45 uppercase">
                CRM Studio · Workflow V3
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-white/80">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              {backendOnline ? 'Laravel MySQL · Sanctum' : 'SHA-256 Local Vault'}
            </span>
          </div>

          <div className="mt-20 max-w-md">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-400 uppercase">
              Cuisine interne · Agence 360°
            </p>
            <h1 className="font-editorial mt-4 text-4xl leading-[1.15] font-bold tracking-tight">
              Pilotez vos clients, vos pôles et vos validations hebdomadaires.
            </h1>
            <p className="mt-5 text-sm leading-relaxed text-white/65">
              Une plateforme unifiée combinant CRM commercial (pipeline, facturation,
              campagnes, trésorerie) et gouvernance opérationnelle par pôles avec contrôle
              d’accès par rôle.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-8">
          <div>
            <div className="font-editorial text-2xl font-bold">5 Pôles</div>
            <div className="mt-1 text-xs text-white/50">
              Social, SEO, Design, Dev, Vidéo
            </div>
          </div>
          <div>
            <div className="font-editorial text-2xl font-bold">3 Rôles</div>
            <div className="mt-1 text-xs text-white/50">
              CEO, RO & Collaborateurs
            </div>
          </div>
          <div>
            <div className="font-editorial text-2xl font-bold">100%</div>
            <div className="mt-1 text-xs text-white/50">
              Sauvegarde JSON portable
            </div>
          </div>
        </div>
      </aside>

      {/* Right Auth Form */}
      <main className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[440px] space-y-6">
          <div className="lg:hidden">
            <div className="font-editorial text-2xl font-bold tracking-tight">
              skaii<span className="font-normal italic text-[var(--text-muted)]">.service</span>
            </div>
            <p className="mt-0.5 text-[10px] font-semibold tracking-[0.2em] text-[var(--text-muted)] uppercase">
              CRM · Cuisine interne · Workflow V3
            </p>
          </div>

          <div className="surface-card p-7 sm:p-8">
            <div className="mb-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                <Lock className="h-3 w-3" />
                {isSetup ? 'Première installation' : 'Accès sécurisé'}
              </span>
              <h2 className="font-editorial mt-3 text-2xl font-bold text-[var(--text-primary)]">
                {isSetup ? 'Créer le compte CEO' : 'Connexion à votre espace'}
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {isSetup
                  ? 'Configurez l’administrateur principal ou explorez la version démo.'
                  : 'Entrez vos identifiants pour accéder au CRM et au workflow.'}
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-500/20 bg-[var(--accent-red-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--accent-red)]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {isSetup && (
                <FormField label="Nom complet du CEO">
                  <input
                    className={inputCls}
                    placeholder="Ex: Khalid Bennani"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </FormField>
              )}

              <FormField label="Adresse email">
                <input
                  className={inputCls}
                  type="email"
                  placeholder="nom@skaii.service"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </FormField>

              <FormField label={isSetup ? `Mot de passe (${minPwLen} caractères min.)` : 'Mot de passe'}>
                <div className="relative">
                  <input
                    className={`${inputCls} pr-10`}
                    type={showPw ? 'text' : 'password'}
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {isSetup && (
                  <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        pwValid ? 'text-[var(--accent-green)]' : 'text-[var(--text-muted)]'
                      }`}
                    />
                    <span
                      className={
                        pwValid ? 'text-[var(--accent-green)]' : 'text-[var(--text-muted)]'
                      }
                    >
                      {password.length}/{minPwLen} caractères minimum
                    </span>
                  </div>
                )}
              </FormField>

              <Button
                type="submit"
                disabled={loading || authChecking}
                className="w-full py-2.5 text-sm"
              >
                {authChecking
                  ? 'Connexion au serveur…'
                  : loading
                  ? 'Vérification…'
                  : isSetup
                  ? 'Initialiser la plateforme'
                  : 'Se connecter'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            {isSetup && (
              <div className="hairline-t mt-6 pt-5">
                <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
                  Découverte instantanée (données agence réalistes)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => initDemoWorkspace('ceo')}
                  >
                    Démo CEO
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => initDemoWorkspace('ro')}
                  >
                    Démo RO
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => initDemoWorkspace('team')}
                  >
                    Démo Équipe
                  </Button>
                </div>

                <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-muted)]">
                  <Upload className="h-3.5 w-3.5" />
                  Restaurer une sauvegarde JSON existante
                  <input
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) importBackup(f);
                    }}
                  />
                </label>
              </div>
            )}

            {!isSetup && (isDemoMode || (backendOnline && backendInitialized)) && (
              <div className="hairline-t mt-6 pt-5">
                <p className="mb-2.5 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  Comptes Démo (mot de passe : SkaiiDemo2026!)
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDemoFill('ceo@skaii.service')}
                  >
                    CEO (Admin)
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDemoFill('ro@skaii.service')}
                  >
                    RO (Yasmine)
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDemoFill('mohamed@skaii.service')}
                  >
                    Collaborateur (SEO)
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDemoFill('karim@skaii.service')}
                  >
                    Collaborateur (Dev)
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
