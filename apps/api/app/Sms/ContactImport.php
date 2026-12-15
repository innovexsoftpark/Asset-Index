<?php

namespace App\Sms;

use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;
use ZipArchive;

/**
 * Reads a contact list from CSV or Excel (.xlsx) into rows keyed by our
 * field names. The first row must be a header; common header names
 * (Mobile, Phone number, মোবাইল, Area ...) are understood.
 */
final class ContactImport
{
    private const MAX_ROWS = 50000;

    private const HEADERS = [
        'phone' => ['phone', 'mobile', 'mobile number', 'phone number', 'number', 'msisdn', 'contact', 'মোবাইল', 'ফোন', 'নম্বর'],
        'name' => ['name', 'full name', 'customer name', 'customer', 'নাম'],
        'email' => ['email', 'e-mail', 'email address', 'ইমেইল'],
        'category' => ['category', 'type', 'customer type'],
        'location' => ['location', 'area', 'city', 'district', 'এলাকা'],
        'interest' => ['interest', 'interested in', 'property type'],
        'budget_min' => ['budget min', 'budget_min', 'min budget'],
        'budget_max' => ['budget max', 'budget_max', 'max budget', 'budget'],
        'notes' => ['notes', 'note', 'comment', 'comments'],
        'tags' => ['tags', 'tag', 'labels'],
        'birthday' => ['birthday', 'date of birth', 'dob', 'জন্মদিন'],
    ];

    /**
     * @param  string[]  $needOneOf  columns of which at least one must be present
     * @return array<int, array<string, string>>
     */
    public static function read(UploadedFile $file, array $needOneOf = ['phone']): array
    {
        $ext = strtolower($file->getClientOriginalExtension());
        $table = $ext === 'xlsx' ? self::xlsx($file->getRealPath()) : self::csv($file->getRealPath());
        if (count($table) < 2) {
            throw ValidationException::withMessages(['file' => 'The file needs a header row and at least one contact.']);
        }
        if (count($table) - 1 > self::MAX_ROWS) {
            throw ValidationException::withMessages(['file' => 'Import at most '.number_format(self::MAX_ROWS).' contacts at a time.']);
        }

        $map = [];
        foreach (array_shift($table) as $i => $header) {
            $h = mb_strtolower(trim(preg_replace('/^\xEF\xBB\xBF/', '', (string) $header)));
            foreach (self::HEADERS as $key => $names) {
                if (in_array($h, $names, true) && ! in_array($key, $map, true)) {
                    $map[$i] = $key;
                }
            }
        }
        if (! array_intersect($needOneOf, $map)) {
            throw ValidationException::withMessages(['file' => $needOneOf === ['phone']
                ? 'No phone column found. Name a column "Phone" or "Mobile".'
                : 'No phone or email column found. Name a column "Phone", "Mobile" or "Email".']);
        }

        $rows = [];
        foreach ($table as $cells) {
            $row = [];
            foreach ($map as $i => $key) {
                $row[$key] = trim((string) ($cells[$i] ?? ''));
            }
            if (implode('', $row) !== '') {
                $rows[] = $row;
            }
        }

        return $rows;
    }

    private static function csv(string $path): array
    {
        $rows = [];
        $h = fopen($path, 'r');
        $first = fgets($h);
        $delimiter = substr_count((string) $first, ';') > substr_count((string) $first, ',') ? ';' : ',';
        rewind($h);
        while (($cells = fgetcsv($h, 0, $delimiter, '"', '')) !== false) {
            $rows[] = $cells;
            if (count($rows) > self::MAX_ROWS + 1) {
                break;
            }
        }
        fclose($h);

        return $rows;
    }

    /** Minimal reader for the first sheet of an .xlsx file (shared and inline strings, numbers). */
    private static function xlsx(string $path): array
    {
        $zip = new ZipArchive;
        if ($zip->open($path) !== true) {
            throw ValidationException::withMessages(['file' => 'This Excel file could not be opened.']);
        }
        $shared = [];
        if (($xml = $zip->getFromName('xl/sharedStrings.xml')) !== false) {
            $sst = simplexml_load_string($xml, options: LIBXML_NONET);
            foreach ($sst->si as $si) {
                $text = (string) $si->t;
                foreach ($si->r as $r) {
                    $text .= (string) $r->t;
                }
                $shared[] = $text;
            }
        }
        $sheet = $zip->getFromName('xl/worksheets/sheet1.xml');
        $zip->close();
        if ($sheet === false) {
            throw ValidationException::withMessages(['file' => 'The Excel file has no first sheet.']);
        }

        $rows = [];
        $doc = simplexml_load_string($sheet, options: LIBXML_NONET);
        foreach ($doc->sheetData->row as $row) {
            $cells = [];
            foreach ($row->c as $c) {
                $col = self::column((string) $c['r']);
                $type = (string) $c['t'];
                $value = match ($type) {
                    's' => $shared[(int) $c->v] ?? '',
                    'inlineStr' => (string) $c->is->t,
                    default => (string) $c->v,
                };
                // Excel stores 01712345678 as the number 1712345678 and may write it as 1.712345678E9.
                if ($type === '' && is_numeric($value) && str_contains(strtoupper($value), 'E')) {
                    $value = number_format((float) $value, 0, '', '');
                }
                $cells[$col] = $value;
            }
            $rows[] = $cells ? array_replace(array_fill(0, max(array_keys($cells)) + 1, ''), $cells) : [];
            if (count($rows) > self::MAX_ROWS + 1) {
                break;
            }
        }

        return $rows;
    }

    private static function column(string $ref): int
    {
        $letters = preg_replace('/\d/', '', $ref);
        $n = 0;
        foreach (str_split($letters) as $ch) {
            $n = $n * 26 + (ord($ch) - 64);
        }

        return $n - 1;
    }
}
