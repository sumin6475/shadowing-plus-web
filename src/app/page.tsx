import { redirect } from "next/navigation";
import AppHome from "./app/page";
import { createSupabaseServerClient } from "@/lib/supabase-server";

// `/` is the library. Signed-out visitors go to the sign-in page.
export default async function RootPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");
  return <AppHome />;
}
