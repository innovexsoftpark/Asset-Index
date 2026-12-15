<?php

use App\Http\Controllers\Api\V1\Admin\CrmController;
use App\Http\Controllers\Api\V1\Admin\ModerationController;
use App\Http\Controllers\Api\V1\Admin\UserController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CarMakeController;
use App\Http\Controllers\Api\V1\FavoriteController;
use App\Http\Controllers\Api\V1\HomeLoanRequestController;
use App\Http\Controllers\Api\V1\InquiryController;
use App\Http\Controllers\Api\V1\LeadController;
use App\Http\Controllers\Api\V1\ListingController;
use App\Http\Controllers\Api\V1\ListingMediaController;
use App\Http\Controllers\Api\V1\LocationController;
use App\Http\Controllers\Api\V1\MyInquiryController;
use App\Http\Controllers\Api\V1\NewsletterController;
use App\Http\Controllers\Api\V1\ReportController;
use App\Http\Controllers\Api\V1\SavedSearchController;
use App\Http\Controllers\Api\V1\ValuationController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('health', fn () => ['status' => 'ok']);

    Route::middleware('throttle:10,1')->group(function () {
        Route::post('auth/register', [AuthController::class, 'register']);
        Route::post('auth/login', [AuthController::class, 'login']);
    });

    Route::get('locations', [LocationController::class, 'index']);
    Route::get('car-makes', [CarMakeController::class, 'index']);
    Route::get('valuation', [ValuationController::class, 'estimate'])->middleware('throttle:30,1');
    Route::post('home-loan-requests', [HomeLoanRequestController::class, 'store'])->middleware('throttle:5,1');
    Route::get('listings', [ListingController::class, 'index']);
    Route::get('listings/{slug}', [ListingController::class, 'show']);
    Route::post('leads', [LeadController::class, 'store'])->middleware('throttle:5,1,leads');
    Route::post('newsletter', [NewsletterController::class, 'store'])->middleware('throttle:5,1,newsletter');
    Route::post('listings/{slug}/inquiries', [InquiryController::class, 'store'])->middleware('throttle:5,1');
    Route::post('listings/{slug}/reports', [ReportController::class, 'store'])->middleware('throttle:5,1,reports');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('auth/logout', [AuthController::class, 'logout']);
        Route::get('auth/me', [AuthController::class, 'me']);
        Route::patch('auth/me', [AuthController::class, 'updateMe']);
        Route::put('auth/password', [AuthController::class, 'updatePassword'])->middleware('throttle:5,1,password');

        // The signed-in user's own things.
        Route::get('me/listings', [ListingController::class, 'mine']);
        Route::get('me/listings/{slug}', [ListingController::class, 'mineShow']);
        Route::get('me/inquiries', [MyInquiryController::class, 'index']);
        Route::get('me/favorites', [FavoriteController::class, 'index']);
        Route::get('me/favorites/slugs', [FavoriteController::class, 'slugs']);
        Route::get('me/saved-searches', [SavedSearchController::class, 'index']);
        Route::post('me/saved-searches', [SavedSearchController::class, 'store']);
        Route::delete('me/saved-searches/{id}', [SavedSearchController::class, 'destroy'])->whereNumber('id');

        // Posting and managing listings (owner only).
        Route::post('listings', [ListingController::class, 'store'])->middleware('throttle:20,60,post-listing');
        Route::put('listings/{slug}', [ListingController::class, 'update']);
        Route::delete('listings/{slug}', [ListingController::class, 'destroy']);
        Route::post('listings/{slug}/sold', [ListingController::class, 'markSold']);
        Route::post('listings/{slug}/media', [ListingMediaController::class, 'store'])->middleware('throttle:30,1,media');
        Route::patch('listings/{slug}/media', [ListingMediaController::class, 'update']);
        Route::delete('listings/{slug}/media/{mediaId}', [ListingMediaController::class, 'destroy'])->whereNumber('mediaId');
        Route::post('listings/{slug}/favorite', [FavoriteController::class, 'store']);
        Route::delete('listings/{slug}/favorite', [FavoriteController::class, 'destroy']);

        Route::prefix('admin')->group(function () {
            Route::get('listings', [ModerationController::class, 'listings']);
            Route::post('listings/{id}/approve', [ModerationController::class, 'approve'])->whereNumber('id');
            Route::post('listings/{id}/reject', [ModerationController::class, 'reject'])->whereNumber('id');
            Route::get('reports', [ModerationController::class, 'reports']);
            Route::patch('reports/{id}', [ModerationController::class, 'updateReport'])->whereNumber('id');
            Route::get('users', [UserController::class, 'index']);
            Route::patch('users/{id}', [UserController::class, 'update'])->whereNumber('id');
        });

        Route::prefix('admin/crm')->group(function () {
            Route::get('summary', [CrmController::class, 'summary']);
            Route::get('pipeline', [CrmController::class, 'pipeline']);
            Route::get('{kind}/{id}/activities', [CrmController::class, 'activities'])->whereNumber('id');
            Route::post('{kind}/{id}/activities', [CrmController::class, 'storeActivity'])->whereNumber('id');
            Route::get('{kind}', [CrmController::class, 'index']);
            Route::patch('{kind}/{id}', [CrmController::class, 'update'])->whereNumber('id');
        });
    });
});
