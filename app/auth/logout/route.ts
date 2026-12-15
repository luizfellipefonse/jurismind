import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    const cookieStore = await cookies();
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll(items: { name: string; value: string; options?: any }[]) { items.forEach(({name,value,options})=>cookieStore.set(name,value,options)); }
      }
    });
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/entrar", request.url), { status: 303 });
}
