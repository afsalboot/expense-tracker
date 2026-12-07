import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

export const createClient = async() => {
    const cookieStore = await cookies();
    // Supabase auth reads Date.now() (token expiry checks). Mark this as
    // request-time work so Cache Components doesn't flag it during prerender.
    await connection();

    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookieToSet){
                    try {
                        cookieToSet.forEach(({name, value, options}) => {
                            cookieStore.set(name,value, options);
                        });
                    } catch {
                        //Cookie updates from Server Components are handled by Proxy
                    }
                },
            },
        }
    );
}