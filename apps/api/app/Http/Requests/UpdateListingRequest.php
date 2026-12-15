<?php

namespace App\Http\Requests;

use App\Models\Listing;

/**
 * Editing sends the whole listing again, checked by the same rules as a new one.
 * The kind of listing (property or car) cannot change: it is taken from the saved listing.
 */
class UpdateListingRequest extends StoreListingRequest
{
    public ?Listing $listing = null;

    protected function prepareForValidation(): void
    {
        $this->listing = $this->user()?->listings()->where('slug', $this->route('slug'))->firstOrFail();
        $this->merge(['vertical' => $this->listing->vertical]);
    }
}
