<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasCluster
{
    public function handle(Request $request, Closure $next, string ...$clusters): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.',
            ], 401);
        }

        if (! $user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun pengguna tidak aktif.',
            ], 403);
        }

        if (! $user->cluster_id) {
            return response()->json([
                'success' => false,
                'message' => 'Pengguna belum terhubung ke klaster.',
            ], 403);
        }

        if ($clusters !== []) {
            $user->loadMissing('cluster');
            $clusterId = (string) $user->cluster_id;
            $clusterCode = (string) ($user->cluster?->code ?? '');

            $allowed = in_array($clusterId, $clusters, true)
                || ($clusterCode !== '' && in_array($clusterCode, $clusters, true));

            if (! $allowed) {
                return response()->json([
                    'success' => false,
                    'message' => 'Akses klaster tidak diizinkan.',
                ], 403);
            }
        }

        return $next($request);
    }
}
