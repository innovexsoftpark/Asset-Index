# Asset Index লাইভ করার গাইড (VPS)

এই গাইড ধরে নেয় আপনার এখনো domain বা hosting নেই। মোট ৬টা ধাপ। ধাপ ৩ থেকে ৫ পর্যন্ত কমান্ড কপি-পেস্ট করলেই হবে।

## ধাপ ১: Domain কিনুন

- নাম ঠিক করুন, যেমন `assetindex.com.bd` বা পছন্দের কোনো `.com`। নামটা খালি আছে কিনা কেনার সাইটেই দেখা যাবে।
- `.com` কেনা যায় Namecheap, Cloudflare Registrar বা Porkbun থেকে (কার্ড লাগে)।
- `.com.bd` দেশের রেজিস্ট্রার বা তাদের reseller থেকে কিনতে হয়; কাগজপত্র লাগতে পারে। কেনার আগে বিক্রেতার কাছে নিয়ম জেনে নিন।
- Domain-এর দাম প্রতি বছর দিতে হয়। auto-renew চালু রাখুন, না হলে মেয়াদ শেষে সাইট বন্ধ হয়ে যাবে।

## ধাপ ২: VPS কিনুন

যেকোনো ভালো কোম্পানি চলবে, যেমন DigitalOcean, Hetzner, Vultr বা Linode। কেনার সময় এগুলো বেছে নিন:

| জিনিস | কী বাছবেন |
| --- | --- |
| Operating system | **Ubuntu 24.04 LTS** (এই গাইড শুধু এটার জন্য লেখা) |
| Region | **Singapore** (বাংলাদেশের সবচেয়ে কাছের সাধারণ অপশন; Bangalore থাকলে সেটাও ভালো) |
| RAM | কমপক্ষে **4 GB** (website build করতে 2 GB-তে আটকে যেতে পারে) |
| CPU | 2 vCPU |
| Disk | 60-80 GB SSD (ছবি বাড়লে পরে বাড়ানো যায়) |
| Backups | কোম্পানির নিজের "automatic backup" অপশন চালু রাখুন |

দাম কোম্পানি ভেদে আলাদা আর ২০২৬-এ কয়েকটা কোম্পানি দাম বদলেছে, তাই এখানে টাকার অঙ্ক লিখিনি। অর্ডার করার আগে কোম্পানির নিজের pricing পেজে মাসিক দাম দেখে নিন।

কেনার পর কোম্পানি আপনাকে একটা **IP address** (যেমন `203.0.113.10`) আর **root password** বা SSH key দেবে। এগুলো কাউকে চ্যাটে পাঠাবেন না।

## ধাপ ৩: সার্ভারে ঢুকে setup script চালান

Windows-এ PowerShell, Mac-এ Terminal খুলুন:

```bash
ssh root@আপনার-IP
```

তারপর (yourdomain.com আর ইমেইলের জায়গায় আপনারটা দিন):

```bash
apt-get update && apt-get install -y git
git clone https://github.com/innovexsoftpark/propertybd.com.git /var/www/assetindex
bash /var/www/assetindex/deploy/setup-server.sh yourdomain.com info.assetindex@gmail.com
```

এটা ১০-২০ মিনিট নেবে। এটা যা করে: nginx, PHP 8.3, PostgreSQL 16, Node 22 বসায়; firewall চালু করে; database বানায় (password নিজে তৈরি করে `.env`-এ রাখে, স্ক্রিনে দেখায় না); website আর API build করে চালু করে; SMS-এর queue worker আর প্রতি মিনিটের scheduler চালু করে। শেষে কোনো demo listing ঢোকায় না।

## ধাপ ৪: Domain-কে সার্ভারের দিকে দেখান (DNS)

Domain যেখান থেকে কিনেছেন, সেখানে DNS সেটিংসে এই ৩টা **A record** দিন, সবগুলোর value আপনার VPS-এর IP:

| Name / Host | Type | Value |
| --- | --- | --- |
| `@` | A | আপনার-IP |
| `www` | A | আপনার-IP |
| `api` | A | আপনার-IP |

DNS ছড়াতে কয়েক মিনিট থেকে কয়েক ঘণ্টা লাগতে পারে। তারপর ফ্রি SSL (https) চালু করুন:

```bash
certbot --nginx -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com -m info.assetindex@gmail.com --agree-tos --redirect
```

তারপর একবার `bash /var/www/assetindex/deploy/deploy.sh` চালান, যাতে website নতুন https ঠিকানা থেকে listing নিয়ে আবার build হয়। এখন `https://yourdomain.com` খুললে সাইট দেখা যাবে।

## ধাপ ৫: নিজের admin account বানান

1. সাইটে গিয়ে নিজের ইমেইল দিয়ে Register করুন।
2. সার্ভারে চালান:

```bash
cd /var/www/assetindex/apps/api && sudo -u www-data php artisan user:make-admin আপনার-ইমেইল
```

এরপর `/dashboard` খুললে admin প্যানেল পাবেন (listing approve, reports, CRM, SMS, Organisation)।

## ধাপ ৬: পরে নতুন আপডেট বসানো

GitHub-এ নতুন কাজ merge হলে সার্ভারে একটা কমান্ড:

```bash
bash /var/www/assetindex/deploy/deploy.sh
```

এটা আগে database-এর backup নেয় (`/var/backups/assetindex/`, সর্বশেষ ১৪টা রাখে), তারপর নতুন কোড এনে build করে restart করে। এটা কোনো ডেটা মোছে না।

## লাইভের পরে যা বাকি থাকবে

- **SMS আসলে পাঠানো:** এখন SMS "Demo mode"-এ আছে, কিছু যায় না। আসল পাঠাতে provider (SSL Wireless বা GreenWeb) থেকে API key, অনুমোদিত sender ID আর রেট লাগবে; সেগুলো `apps/api/.env`-এ বসাতে হবে।
- **ইমেইল:** এখন সাইট কোনো ইমেইল পাঠায় না (`MAIL_MAILER=log`)। Email provider ঠিক হলে চালু হবে।
- **Google Analytics / Meta Pixel / Search Console:** ID দিলে `apps/web/.env.production.local`-এ বসিয়ে `deploy.sh` চালালেই হবে।
- **ছবি রাখার জায়গা:** এখন ছবি সার্ভারের disk-এ থাকে। অনেক ছবি হলে পরে S3-ধরনের storage-এ নেওয়া যায় (`MEDIA_DISK=s3`)।

## কিছু ভুল হলে

```bash
systemctl status assetindex-web assetindex-queue nginx php8.3-fpm
journalctl -u assetindex-web -n 50
tail -n 50 /var/www/assetindex/apps/api/storage/logs/laravel.log
```

এই আউটপুট পাঠালে (password বা key থাকলে মুছে দিয়ে) সমস্যা খুঁজে দেওয়া যাবে।
