"use client"

import { createClient } from '@/lib/supabase/client'
import { Wallet } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'

const RegisterPage = () => {

    const supabase = createClient()
    const router = useRouter()

    const [name, setName] = useState("")
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const [message, setMessage] = useState("")

    const handleRegister = async (e) => {
        e.preventDefault()
        setError("")
        setMessage("")

        if(password.length < 8) {
            setError("Password must contain at least 8 characters.")
            return
        }

        setLoading(true)

        const { data, error} = await supabase.auth.signUp({
            email,
            password,
            options:{
                data:{
                    full_name: name,
                },
                emailRedirectTo:`${window.location.origin}/auth/callback?next=/dashboard`,
            },
        });

        setLoading(false);

        if(error) {
            setError(error.message);
            return
        }

        if(data.session) {
            router.replace("/dashboard");
            router.refresh();
        }else {
            setMessage(
                "Registration successful. Please check your email to verify your account."
            );
        }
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
                Create your account
            </h1>
            <p className='mt-2 text-sm text-muted-foreground'>
                Start managing your money smarter.
            </p>

            <form onSubmit={handleRegister} className='mt-8 space-y-5'>
                <div>
                    <label className='mb-2 block text-sm font-medium'>
                        Full name
                    </label>
                    <input required value={name} onChange={(e)=>setName(e.target.value)} className='w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring' placeholder='Your name'/>
                </div>
                <div>
                    <label className='mb-2 block text-sm font-medium'>
                        Email
                    </label>
                    <input required type='email' value={email} onChange={(e)=>setEmail(e.target.value)} className='w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring' placeholder='yourname@example.com' />
                </div>
                <div>
                    <label className='mb-2 block text-sm font-medium'>
                        Password
                    </label>
                    <input required type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className='w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring' placeholder='At least 8 characters' />
                </div>

                {/* Error */}
                {error && (
                    <div className='rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive'>
                        {error}
                    </div>
                )}
                {/* Success */}
                {message && (
                    <div className='rounded-lg border border-border bg-muted p-3 text-sm text-foreground'>
                        {message}
                    </div>
                )}

                <button type='submit' disabled={loading} className='w-full rounded-lg bg-primary py-3 font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'>
                    {loading ? "Creating account...." : "Create account"}
                </button>
            </form>

            {/* Login Link */}
            <p className='mt-6 text-center text-sm text-muted-foreground'>
                Already have an account?{" "}
                <Link href="/login" className='font-semibold text-foreground underline-offset-4 hover:underline'>
                Sign in
                </Link>
            </p>
            <p className='mt-8 text-center text-xs text-muted-foreground'>
                © 2026 SpendWise. All rights reserved.
            </p>
        </div>
    </main>
  );
}

export default RegisterPage
