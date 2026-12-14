<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Route middleware: permission:{key}. Refuses with 403 unless the signed-in
 * user holds the permission (admins always do).
 */
class EnsurePermission
{
    public function handle(Request $request, Closure $next, string $key): Response
    {
        abort_unless($request->user()?->hasPermission($key), 403, 'You do not have permission to do this.');

        return $next($request);
    }
}
