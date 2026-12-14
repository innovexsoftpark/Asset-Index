<?php

namespace App\Providers;

use App\Models\Listing;
use App\Observers\ListingSmsObserver;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Listing::observe(ListingSmsObserver::class);
    }
}
