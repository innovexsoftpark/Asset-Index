<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;

/**
 * Turns an uploaded photo into a clean JPEG: turned upright from the camera's
 * orientation tag, shrunk (never cropped) to at most MAX_SIDE pixels on its
 * longest side, and saved again, which drops the EXIF data such as the GPS
 * position of the owner's home.
 */
class PhotoProcessor
{
    public const MAX_SIDE = 2000;

    public static function toJpeg(UploadedFile $file): string
    {
        $bytes = file_get_contents($file->getRealPath());
        $image = $bytes === false ? false : @imagecreatefromstring($bytes);
        if ($image === false) {
            throw ValidationException::withMessages(['photos' => 'One of the photos could not be read.']);
        }

        $image = self::upright($image, $file);

        $w = imagesx($image);
        $h = imagesy($image);
        $scale = min(1, self::MAX_SIDE / max($w, $h));
        if ($scale < 1) {
            $resized = imagescale($image, (int) round($w * $scale), (int) round($h * $scale), IMG_BICUBIC);
            imagedestroy($image);
            $image = $resized;
        }

        // Flatten transparent PNG/WebP onto white so the JPEG has no black background.
        $canvas = imagecreatetruecolor(imagesx($image), imagesy($image));
        imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255));
        imagecopy($canvas, $image, 0, 0, 0, 0, imagesx($image), imagesy($image));
        imagedestroy($image);

        ob_start();
        imagejpeg($canvas, null, 85);
        imagedestroy($canvas);

        return (string) ob_get_clean();
    }

    private static function upright(\GdImage $image, UploadedFile $file): \GdImage
    {
        if ($file->getMimeType() !== 'image/jpeg' || ! function_exists('exif_read_data')) {
            return $image;
        }
        $orientation = (@exif_read_data($file->getRealPath()) ?: [])['Orientation'] ?? 1;
        $angle = match ((int) $orientation) {
            3 => 180,
            6 => -90,
            8 => 90,
            default => 0,
        };

        return $angle === 0 ? $image : (imagerotate($image, $angle, 0) ?: $image);
    }
}
