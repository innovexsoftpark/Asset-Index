<?php

namespace App\Observers;

use App\Models\Listing;
use App\Sms\Automations;

/** Tells the seller when their ad is approved or rejected, and alerts interested buyers when it goes live. */
class ListingSmsObserver
{
    public function updated(Listing $listing): void
    {
        if (! $listing->wasChanged('status')) {
            return;
        }
        $this->changed($listing);
    }

    public function created(Listing $listing): void
    {
        if ($listing->status === Listing::STATUS_PUBLISHED) {
            app(Automations::class)->newListing($listing);
        }
    }

    private function changed(Listing $listing): void
    {
        $automations = app(Automations::class);
        if (in_array($listing->status, [Listing::STATUS_PUBLISHED, Listing::STATUS_REJECTED], true)) {
            $owner = $listing->user;
            if ($owner?->phone) {
                $automations->fire('listing.status_changed', $listing, [
                    'phone' => $owner->phone, 'name' => $owner->name, 'listing' => $listing,
                    'extra' => ['listing_status' => $listing->status === Listing::STATUS_PUBLISHED ? 'live' : 'not approved'],
                ], $listing->id.'-'.$listing->status);
            }
        }
        if ($listing->status === Listing::STATUS_PUBLISHED) {
            $automations->newListing($listing);
        }
    }
}
