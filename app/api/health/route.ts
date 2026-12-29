export const dynamic = "force-dynamic";
export function GET() {
  return Response.json({
    sarvam: Boolean(process.env.SARVAM_API_KEY),
    database: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && process.env.SUPABASE_SECRET_KEY),
  });
}
