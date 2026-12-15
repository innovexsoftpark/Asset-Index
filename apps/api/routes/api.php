<?php

use App\Http\Controllers\Api\V1\Admin\CrmController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CarMakeController;
use App\Http\Controllers\Api\V1\HomeLoanRequestController;
use App\Http\Controllers\Api\V1\InquiryController;
use App\Http\Controllers\Api\V1\LeadController;
use App\Http\Controllers\Api\V1\ListingController;
use App\Http\Controllers\Api\V1\LocationController;
use App\Http\Controllers\Api\V1\NewsletterController;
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

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('auth/logout', [AuthController::class, 'logout']);
        Route::get('auth/me', [AuthController::class, 'me']);
        Route::get('me/listings', [ListingController::class, 'mine']);
        Route::post('listings', [ListingController::class, 'store']);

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
