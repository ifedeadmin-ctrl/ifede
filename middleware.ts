import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient } from './lib/supabase/admin';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value: '', ...options });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const url = request.nextUrl.clone();
  const path = url.pathname;

  // Static files, images, api routes, and icons should bypass redirects
  if (
    path.startsWith('/_next') ||
    path.startsWith('/api') ||
    path.startsWith('/static') ||
    path.includes('.') ||
    path === '/suspended'
  ) {
    return response;
  }

  // Define public routes
  const isPublicRoute =
    path === '/login' ||
    path === '/register' ||
    path === '/join' ||
    path === '/'; // Waitlist landing is public

  if (!user) {
    // Unauthenticated users trying to access protected routes
    if (!isPublicRoute && path !== '/login') {
      url.pathname = '/login';
      return NextResponse.redirect(url);
    }
  } else {
    // Fetch profile details using Admin Client to bypass RLS issues in middleware
    const adminSupabase = createAdminClient();
    const { data: profile, error: profileError } = await adminSupabase
      .from('profiles')
      .select('gender, name, is_banned')
      .eq('id', user.id)
      .single();

    if (profileError) {
      console.error('Middleware profile fetch error:', profileError);
    } else {
      console.log('Middleware profile fetch success:', profile);
    }

    // 1. Check if user is banned
    if (profile?.is_banned) {
      if (path !== '/suspended') {
        url.pathname = '/suspended';
        return NextResponse.redirect(url);
      }
      return response;
    }

    // 2. Check onboarding status (profile incomplete)
    const isOnboardingIncomplete = !profile?.gender || !profile?.name;

    if (isOnboardingIncomplete) {
      if (path !== '/setup') {
        url.pathname = '/setup';
        return NextResponse.redirect(url);
      }
    } else {
      // 3. User is authenticated and has profile -> redirect away from login/register
      if (isPublicRoute && path !== '/') {
        url.pathname = '/discover';
        return NextResponse.redirect(url);
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
