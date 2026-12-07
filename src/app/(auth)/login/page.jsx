"use client";

import { createClient } from '@/lib/supabase/client';
import { Wallet } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { Suspense, useState } from 'react'
import { AuthErrorNotice } from '@/components/auth/auth-error-notice';

const LoginPage = () => {

    const supabase = createClient()
    const router = useRouter()

    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    const handleLogin = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError("");

        const {error} = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        setLoading(false);

        if(error) {
            setError(error.message);
            return;
        }

        router.replace("/dashboard");
        router.refresh();
    }
  return (
    <main className='flex min-h-screen items-center justify-center bg-background p-4 text-foreground'>
      <div className='w-full max-w-md rounded-2xl border border-border bg-card p-8 text-card-foreground shadow-sm'>

        {/* Logo */}
        <div className='mb-8 flex items-center gap-3'>
            <div className='rounded-xl bg-primary p-3 text-primary-foreground'>
                <Wallet size={24}/>
            </div>

            <span className='text-lg font-bold tracking-tight'>
                SpendWise
            </span>
        </div>
        {/* Heading */}
        <h1 className='text-2xl font-bold tracking-tight'>
            Welcome back
        </h1>

        <p className=' mt-2 text-sm text-muted-foreground'>
            Sign in to your expense tracker.
        </p>

        <Suspense fallback={null}>
            <AuthErrorNotice />
        </Suspense>

        {/* Login Form */}
        <form onSubmit={handleLogin} className='mt-8 space-y-5'>
            <div>
                <label className='mb-2 block text-sm font-medium'>
                    Email
                </label>

                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className='w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring' placeholder='you@example.com' />
            </div>

            <div>
                <label className='mb-2 block text-sm font-medium'>
                    Password
                </label>

                <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className='w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring' placeholder='Your password' />
            </div>

            {/* Forgot Password */}
            <div className='text-right'>
                <Link href="/forgot-password" className='text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline'>
                Forgot password?
                </Link>
            </div>

            {error && (
                <div className='rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive '>
                    {error}
                </div>
            )}

            {/* Submit */}
            <button type='submit' disabled={loading} className='w-full rounded-lg bg-primary py-3 font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50' >
                {loading ? "Signing in..." : "Sign in"}
            </button>
        </form>
        {/* Register Link */}
        <p className='mt-6 text-center text-sm text-muted-foreground'>
            Don&apos;t have an account?{" "}
            <Link href="/register" className='font-semibold text-foreground underline-offset-4 hover:underline'>
            Create account
            </Link>
        </p>

        {/* Footer */}
        <p className='mt-8 text-center text-xs text-muted-foreground'>
            © 2026 SpendWise. All rights reserved.
        </p>
      </div>
    </main>
  )
}

export default LoginPage
