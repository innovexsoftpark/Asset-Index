<?php

use App\Http\Controllers\Api\V1\Admin\AuditLogController;
use App\Http\Controllers\Api\V1\Admin\BranchController;
use App\Http\Controllers\Api\V1\Admin\CrmController;
use App\Http\Controllers\Api\V1\Admin\Marketing\ContactController;
use App\Http\Controllers\Api\V1\Admin\Marketing\MarketingOverviewController;
use App\Http\Controllers\Api\V1\Admin\ModerationController;
use App\Http\Controllers\Api\V1\Admin\RoleController;
use App\Http\Controllers\Api\V1\Admin\Sms\SmsAutomationController;
use App\Http\Controllers\Api\V1\Admin\Sms\SmsCampaignController;
use App\Http\Controllers\Api\V1\Admin\Sms\SmsContactController;
use App\Http\Controllers\Api\V1\Admin\Sms\SmsDashboardController;
use App\Http\Controllers\Api\V1\Admin\Sms\SmsDirectController;
use App\Http\Controllers\Api\V1\Admin\Sms\SmsGatewayController;
use App\Http\Controllers\Api\V1\Admin\Sms\SmsGroupController;
use App\Http\Controllers\Api\V1\Admin\Sms\SmsReportController;
use App\Http\Controllers\Api\V1\Admin\Sms\SmsSuppressionController;
use App\Http\Controllers\Api\V1\Admin\Sms\SmsTemplateController;
use App\Http\Controllers\Api\V1\Admin\StaffController;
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
use App\Http\Controllers\Api\V1\Sms\SmsWebhookController;
use App\Http\Controllers\Api\V1\ValuationController;
use Illuminate\Http\Request;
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

    // Called by the SMS provider. Each call must carry ?token=SMS_WEBHOOK_TOKEN.
    Route::middleware('throttle:120,1')->prefix('sms/webhooks/{provider}')->group(function () {
        Route::post('delivery', [SmsWebhookController::class, 'delivery']);
        Route::post('inbound', [SmsWebhookController::class, 'inbound']);
    });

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

        Route::get('me/permissions', fn (Request $r) => [
            'permissions' => $r->user()->permissionKeys(),
            'roles' => $r->user()->roles()->pluck('name'),
        ]);

        // Organisation and access (Phase 1). Each route needs its permission.
        Route::prefix('admin')->group(function () {
            Route::get('branches', [BranchController::class, 'index'])->middleware('permission:branches.view');
            Route::middleware('permission:branches.manage')->group(function () {
                Route::post('branches', [BranchController::class, 'store']);
                Route::patch('branches/{branch}', [BranchController::class, 'update']);
                Route::post('branches/{branch}/departments', [BranchController::class, 'storeDepartment']);
                Route::patch('departments/{department}', [BranchController::class, 'updateDepartment']);
                Route::delete('departments/{department}', [BranchController::class, 'destroyDepartment']);
            });

            Route::get('roles', [RoleController::class, 'index'])->middleware('permission:staff.view');
            Route::middleware('permission:roles.manage')->group(function () {
                Route::post('roles', [RoleController::class, 'store']);
                Route::patch('roles/{role}', [RoleController::class, 'update']);
                Route::delete('roles/{role}', [RoleController::class, 'destroy']);
            });

            Route::get('staff', [StaffController::class, 'index'])->middleware('permission:staff.view');
            Route::patch('staff/{user}', [StaffController::class, 'update'])->middleware('permission:staff.manage');

            Route::get('audit-logs', [AuditLogController::class, 'index'])->middleware('permission:audit.view');
        });

        // Bulk SMS. Branch limits are applied inside the controllers.
        Route::prefix('admin/sms')->group(function () {
            Route::middleware('permission:sms.view')->group(function () {
                Route::get('dashboard', SmsDashboardController::class);
                Route::get('contacts', [SmsContactController::class, 'index']);
                Route::get('contacts/duplicates', [SmsContactController::class, 'duplicates']);
                Route::get('contacts/{contact}', [SmsContactController::class, 'show'])->whereNumber('contact');
                Route::get('groups', [SmsGroupController::class, 'index']);
                Route::get('templates', [SmsTemplateController::class, 'index']);
                Route::post('templates/preview', [SmsTemplateController::class, 'preview']);
                Route::get('campaigns', [SmsCampaignController::class, 'index']);
                Route::get('campaigns/{campaign}', [SmsCampaignController::class, 'show'])->whereNumber('campaign');
                Route::get('campaigns/{campaign}/progress', [SmsCampaignController::class, 'progress'])->whereNumber('campaign');
                Route::get('automations', [SmsAutomationController::class, 'index']);
                Route::get('suppressions', [SmsSuppressionController::class, 'index']);
            });

            Route::middleware('permission:sms.contacts.manage')->group(function () {
                Route::post('contacts', [SmsContactController::class, 'store']);
                Route::get('contacts/export', [SmsContactController::class, 'export']);
                Route::post('contacts/import', [SmsContactController::class, 'import']);
                Route::post('contacts/import-crm', [SmsContactController::class, 'importCrm']);
                Route::patch('contacts/{contact}', [SmsContactController::class, 'update'])->whereNumber('contact');
                Route::delete('contacts/{contact}', [SmsContactController::class, 'destroy'])->whereNumber('contact');
                Route::post('contacts/{contact}/consent', [SmsContactController::class, 'consent'])->whereNumber('contact');
                Route::post('groups', [SmsGroupController::class, 'store']);
                Route::patch('groups/{group}', [SmsGroupController::class, 'update']);
                Route::delete('groups/{group}', [SmsGroupController::class, 'destroy']);
                Route::post('groups/{group}/members', [SmsGroupController::class, 'members']);
                Route::post('suppressions', [SmsSuppressionController::class, 'store']);
                Route::delete('suppressions/{suppression}', [SmsSuppressionController::class, 'destroy']);
            });

            Route::middleware('permission:sms.campaigns.create')->group(function () {
                Route::post('templates', [SmsTemplateController::class, 'store']);
                Route::patch('templates/{template}', [SmsTemplateController::class, 'update']);
                Route::delete('templates/{template}', [SmsTemplateController::class, 'destroy']);
                Route::post('campaigns', [SmsCampaignController::class, 'store']);
                Route::post('campaigns/estimate', [SmsCampaignController::class, 'estimate']);
                Route::patch('campaigns/{campaign}', [SmsCampaignController::class, 'update'])->whereNumber('campaign');
                Route::delete('campaigns/{campaign}', [SmsCampaignController::class, 'destroy'])->whereNumber('campaign');
                Route::post('campaigns/{campaign}/test', [SmsCampaignController::class, 'test'])->whereNumber('campaign')->middleware('throttle:10,1');
                Route::post('campaigns/{campaign}/submit', [SmsCampaignController::class, 'submit'])->whereNumber('campaign');
                // Creator or approver; checked in the controller.
                Route::post('campaigns/{campaign}/send', [SmsCampaignController::class, 'send'])->whereNumber('campaign');
            });

            Route::middleware('permission:sms.campaigns.approve')->group(function () {
                Route::post('campaigns/{campaign}/approve', [SmsCampaignController::class, 'approve'])->whereNumber('campaign');
                Route::post('campaigns/{campaign}/reject', [SmsCampaignController::class, 'reject'])->whereNumber('campaign');
                Route::post('campaigns/{campaign}/pause', [SmsCampaignController::class, 'pause'])->whereNumber('campaign');
                Route::post('campaigns/{campaign}/resume', [SmsCampaignController::class, 'resume'])->whereNumber('campaign');
                Route::post('campaigns/{campaign}/cancel', [SmsCampaignController::class, 'cancel'])->whereNumber('campaign');
            });

            Route::post('send', SmsDirectController::class)->middleware(['permission:sms.send.direct', 'throttle:30,1']);

            Route::middleware('permission:sms.templates.approve')->group(function () {
                Route::post('templates/{template}/approve', [SmsTemplateController::class, 'approve']);
                Route::patch('automations/{automation}', [SmsAutomationController::class, 'update']);
            });

            Route::middleware('permission:sms.gateway.manage')->group(function () {
                Route::get('gateway', [SmsGatewayController::class, 'index']);
                Route::patch('gateway/providers/{provider}', [SmsGatewayController::class, 'update']);
                Route::put('gateway/providers/{provider}/settings', [SmsGatewayController::class, 'settings']);
                Route::post('gateway/providers/{provider}/test', [SmsGatewayController::class, 'test'])->middleware('throttle:10,1');
                Route::post('gateway/providers/{provider}/senders', [SmsGatewayController::class, 'storeSender']);
                Route::patch('gateway/senders/{sender}', [SmsGatewayController::class, 'updateSender']);
                Route::delete('gateway/senders/{sender}', [SmsGatewayController::class, 'destroySender']);
                Route::post('gateway/balance', [SmsGatewayController::class, 'storeBalance']);
            });

            Route::middleware('permission:sms.reports.view')->group(function () {
                Route::get('gateway/balance', [SmsGatewayController::class, 'balance']);
                Route::get('reports/{type}', SmsReportController::class);
            });
        });

        // Marketing: dashboard and the shared SMS + email contact list.
        Route::prefix('admin/marketing')->group(function () {
            Route::get('overview', MarketingOverviewController::class)->middleware('permission:marketing.view');
            Route::middleware('permission:contacts.view')->group(function () {
                Route::get('contacts', [ContactController::class, 'index']);
                Route::get('contacts/duplicates', [ContactController::class, 'duplicates']);
                Route::get('contacts/tags', [ContactController::class, 'tags']);
                Route::get('contacts/{contact}', [ContactController::class, 'show'])->whereNumber('contact');
            });
            Route::middleware('permission:contacts.manage')->group(function () {
                Route::post('contacts', [ContactController::class, 'store']);
                Route::get('contacts/export', [ContactController::class, 'export'])->middleware('throttle:20,1');
                Route::post('contacts/import', [ContactController::class, 'import'])->middleware('throttle:20,1');
                Route::patch('contacts/{contact}', [ContactController::class, 'update'])->whereNumber('contact');
                Route::delete('contacts/{contact}', [ContactController::class, 'destroy'])->whereNumber('contact');
                Route::post('contacts/{contact}/consent', [ContactController::class, 'consent'])->whereNumber('contact');
                Route::post('contacts/{contact}/notes', [ContactController::class, 'note'])->whereNumber('contact');
            });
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
