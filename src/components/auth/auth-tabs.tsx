'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { LoginForm } from './login-form';
import { RegisterForm } from './register-form';

type Tab = 'login' | 'registro';

export function AuthTabs({ defaultTab = 'login' }: { defaultTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(defaultTab);

  return (
    <div className="space-y-6">
      {/* Volver al inicio */}
      <Link
        href="/"
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-brand-primary transition-colors"
      >
        <ArrowLeft className="size-3.5" />
        Volver al inicio
      </Link>

      {/* Toggle */}
      <div className="flex rounded-xl bg-muted p-1">
        <button
          type="button"
          onClick={() => setTab('login')}
          className={cn(
            'flex-1 rounded-lg py-2 text-sm font-medium transition-all',
            tab === 'login'
              ? 'bg-white text-brand-primary shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          Iniciar sesión
        </button>
        <button
          type="button"
          onClick={() => setTab('registro')}
          className={cn(
            'flex-1 rounded-lg py-2 text-sm font-medium transition-all',
            tab === 'registro'
              ? 'bg-white text-brand-primary shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          Registrarse
        </button>
      </div>

      {/* Formulario activo */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18, ease: 'easeInOut' }}
        >
          {tab === 'login' ? <LoginForm /> : <RegisterForm />}
        </motion.div>
      </AnimatePresence>

      {/* Hint de cambio de tab */}
      <p className="text-center text-sm text-muted-foreground">
        {tab === 'login' ? (
          <>
            ¿No tienes cuenta?{' '}
            <button
              type="button"
              onClick={() => setTab('registro')}
              className="font-medium text-brand-primary hover:text-brand-primary-hover"
            >
              Regístrate
            </button>
          </>
        ) : (
          <>
            ¿Ya tienes cuenta?{' '}
            <button
              type="button"
              onClick={() => setTab('login')}
              className="font-medium text-brand-primary hover:text-brand-primary-hover"
            >
              Inicia sesión
            </button>
          </>
        )}
      </p>
      <p className="text-center text-sm text-muted-foreground">
        ¿Eres graduado sin correo institucional?{' '}
        <Link href="/solicitar-acceso" className="font-medium text-brand-primary hover:text-brand-primary-hover">
          Solicita acceso
        </Link>
      </p>
    </div>
  );
}
