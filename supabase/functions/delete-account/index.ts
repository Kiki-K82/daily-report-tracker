// Supabase Edge Function: permanently deletes the signed-in user's account and all their data
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
}

Deno.serve(async (req) => {
    // Browsers check permission first with an "OPTIONS" request
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

    try {
        // Admin access: this key exists only on the server, never in the app
        const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!); // the new secret keys
        const admin = createClient(Deno.env.get("SUPABASE_URL")!, secretKeys["default"]);

        // 1. Who is asking? Read from their own sign-in, so nobody can delete someone else's account
        const jwt = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
        const { data: { user }, error: userError } = await admin.auth.getUser(jwt);
        if (userError || !user) return json({ error: "Not signed in." }, 401);

        // 2. Photo files: every report folder inside the user's folder
        const { data: folders, error: listError } = await admin.storage.from("photos").list(user.id, { limit: 1000 });
        if (listError) throw listError;
        for (const folder of folders ?? []) {
            const prefix = `${user.id}/${folder.name}`;
            const { data: files, error } = await admin.storage.from("photos").list(prefix, { limit: 1000 });
            if (error) throw error;
            const paths = (files ?? []).map((f) => `${prefix}/${f.name}`);
            if (paths.length > 0) {
                const { error: removeError } = await admin.storage.from("photos").remove(paths);
                if (removeError) throw removeError;
            }
        }

        // 3. The user's rows in each table
        for (const table of ["reports", "projects", "profiles"]) {
            const { error } = await admin.from(table).delete().eq("user_id", user.id);
            if (error) throw error;
        }

        // 4. The login itself
        const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
        if (deleteError) throw deleteError;

        return json({ ok: true });
    } catch (err) {
        console.error("Delete account failed:", err);
        return json({ error: err instanceof Error ? err.message : String(err) }, 500);
    }
});