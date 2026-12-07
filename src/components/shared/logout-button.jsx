"use client";

import { createClient } from "@/lib/supabase/client";
import { Loader2, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

const LogoutButton = () => {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const handleLogout = async () => {
        setLoading(true);

        const supabase = createClient();

        const { error } = await supabase.auth.signOut();

        if (error) {
            console.error("Logout failed:", error.message);
            setLoading(false);
            return;
        }

        router.replace("/login");
        router.refresh();
    };

    return (
        <button
            onClick={handleLogout}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
            {loading ? (
                <>
                    <Loader2 size={16} className="animate-spin" />
                    Logging out...
                </>
            ) : (
                <>
                    <LogOut size={16} />
                    Logout
                </>
            )}
        </button>
    );
};

export default LogoutButton;