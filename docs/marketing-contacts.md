# Marketing dashboard and shared contacts

Phase 3 (marketing dashboard) and Phase 4 (contacts) of the Email & SMS marketing plan.
Admin page: `/dashboard/marketing` (tabs: Overview, Contacts; English/Bangla; light/dark).

## One contact list for SMS and email

- Table `sms_contacts` is renamed to `contacts` (the migration keeps every row).
- `phone` is now optional and `email` is new; a database CHECK requires a phone or an email.
- SMS consent keeps the old columns (`consent_status`, `consent_at`, `opted_out_at`).
  Email consent has its own: `email_consent_status`, `email_consent_at`, `email_opted_out_at`.
  Every change is recorded in `sms_consent_records` with a `channel` (sms or email) and the evidence.
- `App\Models\Contact` is the shared model. `SmsContact` extends it with a scope that only
  returns contacts with a phone, so Bulk SMS behaves exactly as before.
- New tables: `email_suppressions` (addresses never to email) and `contact_activities`
  (timeline: added, imported, edited, consent changes, notes).
- Duplicate phone or email is refused with the id of the existing contact.

## Email is not connected

No email provider is set up yet. The overview returns every email figure as `null`, shown as
"—" (not available), never 0. Opens will be labelled "estimated" because mail apps hide or fake them.
SMS figures leave out demo and test messages.

## API (`/api/v1/admin/marketing`, Sanctum token)

| Method | Path | Permission |
|---|---|---|
| GET | `overview` | `marketing.view` |
| GET | `contacts`, `contacts/{id}`, `contacts/duplicates`, `contacts/tags` | `contacts.view` |
| POST | `contacts` | `contacts.manage` |
| PATCH / DELETE | `contacts/{id}` | `contacts.manage` |
| POST | `contacts/{id}/consent` (`channel`, `action`, `evidence`) | `contacts.manage` |
| POST | `contacts/{id}/notes` | `contacts.manage` |
| POST | `contacts/import` (CSV or Excel, `dry_run` to check first) | `contacts.manage` |
| GET | `contacts/export?format=csv|xlsx` | `contacts.manage` |

`contacts.all-branches` lets a user see contacts of every branch; without it, only their own branch.
Role `admin` has all of these.

Granting consent always needs evidence (how the person agreed). Imports never grant consent
unless a consent basis is given for the chosen channels.

## Deploy

```
php artisan migrate
php artisan db:seed --class=RolesAndPermissionsSeeder
```

## Tests

`tests/Feature/MarketingContactsTest.php` (12 tests). Full API suite: 94 tests.
