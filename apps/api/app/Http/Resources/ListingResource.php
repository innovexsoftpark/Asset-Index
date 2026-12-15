<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Shape matches the Listing type in apps/web/src/lib/api.ts. */
class ListingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $property = $this->relationLoaded('property') ? $this->property : null;
        $car = $this->relationLoaded('car') ? $this->car : null;

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'vertical' => $this->vertical,
            'purpose' => $this->purpose,
            'title' => $this->title,
            'description' => $this->description,
            'price' => $this->price,
            'price_negotiable' => $this->price_negotiable,
            'status' => $this->when($request->user()?->id === $this->user_id || $request->user()?->isAdmin(), $this->status),
            'location' => $this->location ? new LocationResource($this->location) : null,
            'address' => $this->address,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'published_at' => $this->published_at?->toIso8601String(),
            'property' => $property ? [
                'type' => $property->type,
                'size' => $property->size,
                'size_unit' => $property->size_unit,
                'size_sqft' => $property->size_sqft,
                'bedrooms' => $property->bedrooms,
                'bathrooms' => $property->bathrooms,
                'floor' => $property->floor,
                'furnishing' => $property->furnishing,
                'handover' => $property->handover,
            ] : null,
            'car' => $car ? [
                'car_make_id' => $car->car_make_id,
                'car_model_id' => $car->car_model_id,
                'make' => $car->make?->name,
                'model' => $car->model?->name,
                'year' => $car->year,
                'mileage_km' => $car->mileage_km,
                'fuel' => $car->fuel,
                'transmission' => $car->transmission,
                'body_type' => $car->body_type,
                'engine_cc' => $car->engine_cc,
                'condition' => $car->condition,
            ] : null,
            'cover_url' => $this->whenLoaded('media', fn () => ($this->media->firstWhere('is_cover', true) ?? $this->media->first())?->url()),
            'media' => $this->whenLoaded('media', fn () => $this->media->map(fn ($m) => [
                'id' => $m->id,
                'url' => $m->url(),
                'is_cover' => $m->is_cover,
            ])->values()),
            'seller' => $this->when($request->user()?->isAdmin() && $this->relationLoaded('user'), fn () => $this->user?->only(['name', 'email', 'phone'])),
            'open_reports' => $this->whenCounted('reports'),
            'rejection_reason' => $this->when($request->user()?->id === $this->user_id || $request->user()?->isAdmin(), $this->rejection_reason),
        ];
    }
}
