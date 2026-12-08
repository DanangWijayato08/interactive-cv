# Panduan Deployment Self-Hosted Production (`web_porto`)

Dokumen ini menjelaskan cara men-deploy monorepo `web_porto` (Vue 3 + Express 5 + Custom Mini-CMS) pada **Linux Server** menggunakan **Nginx Reverse Proxy** dan **PM2** sehingga perubahan `data.json` dan gambar `uploads/` di `/admin` tersimpan secara permanen dan aman saat `git pull`.

> **Catatan tentang `vercel.json`:** File `vercel.json` di root repository hanya dipertahankan sebagai referensi historis dari arsitektur lama dan **tidak digunakan** pada deployment self-hosted ini.

---

## 1. Prasyarat Server
- **OS:** Ubuntu 22.04 / 24.04 LTS (atau distro Linux setara)
- **Node.js:** v20 LTS atau v22 LTS (`node -v`, `npm -v`)
- **PM2:** `sudo npm install -g pm2`
- **Nginx:** `sudo apt update && sudo apt install -y nginx`
- **Git:** `sudo apt install -y git`

---

## 2. First-Time Setup di Server

### A. Clone Repository
```bash
sudo mkdir -p /var/www/web_porto
sudo chown -R $USER:$USER /var/www/web_porto
git clone https://github.com/DanangWijayato08/interactive-cv.git /var/www/web_porto
cd /var/www/web_porto
```

### B. Siapkan Direktori Data Persisten (`/var/lib/web_porto`)
Pisahkan `data.json` dan `uploads/` di luar folder Git agar tidak pernah hilang atau konflik saat `git pull`:
```bash
sudo mkdir -p /var/lib/web_porto/uploads /var/log/pm2 /var/backups/web_porto
sudo chown -R $USER:$USER /var/lib/web_porto /var/log/pm2 /var/backups/web_porto

# Salin data awal & gambar yang sudah ada dari repo (jika ada)
cp -n /var/www/web_porto/backend/data.json /var/lib/web_porto/data.json 2>/dev/null || \
  cp /var/www/web_porto/backend/data.example.json /var/lib/web_porto/data.json

cp -rn /var/www/web_porto/backend/uploads/* /var/lib/web_porto/uploads/ 2>/dev/null || true

# Pastikan Nginx (www-data) bisa membaca folder uploads
chmod -R a+rX /var/lib/web_porto/uploads
```

### C. Konfigurasi Environment Backend (`backend/.env`)
Generate token admin acak yang kuat (minimal 16 karakter; rekomendasi 64 hex chars):
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Salin template dan isi nilainya:
```bash
cp /var/www/web_porto/backend/.env.example /var/www/web_porto/backend/.env
nano /var/www/web_porto/backend/.env
```

Contoh isi `backend/.env` untuk production:
```env
NODE_ENV=production
HOST=127.0.0.1
PORT=3000
ADMIN_TOKEN=isi-dengan-hasil-random-hex-64-karakter
DATA_DIR=/var/lib/web_porto
CORS_ORIGIN=https://domain-anda.com,https://www.domain-anda.com
```
Lindungi permission file `.env`:
```bash
chmod 600 /var/www/web_porto/backend/.env
```

### D. Build Frontend, Install Backend & Jalankan PM2
```bash
chmod +x /var/www/web_porto/deploy/deploy.sh /var/www/web_porto/deploy/backup.sh
/var/www/web_porto/deploy/deploy.sh
```

Aktifkan PM2 agar otomatis hidup saat server reboot:
```bash
pm2 startup
# Jalankan perintah sudo yang ditampilkan oleh PM2, lalu:
pm2 save
```

### E. Konfigurasi Nginx
```bash
sudo cp /var/www/web_porto/deploy/nginx.conf /etc/nginx/sites-available/web_porto
sudo nano /etc/nginx/sites-available/web_porto   # Ganti domain-anda.com
sudo ln -sf /etc/nginx/sites-available/web_porto /etc/nginx/sites-enabled/web_porto
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

---

## 3. Menghapus Tracking Git untuk `data.json` & `uploads/` (Jika Sebelumnya Terlanjur Di-commit)
File `.gitignore` sudah diperbarui untuk mengabaikan `backend/data.json` dan `backend/uploads/*`. Jika di repository Git Anda file tersebut sebelumnya sudah terlanjur di-track, jalankan perintah berikut **sekali saja di lokal** agar Git berhenti melacaknya **tanpa menghapus file di disk**:

```bash
git rm --cached backend/data.json
git rm -r --cached backend/uploads/
git add backend/uploads/.gitkeep .gitignore
git commit -m "chore: stop tracking runtime CMS data and uploads"
git push origin main
```

---

## 4. Setup HTTPS

### Opsi A: VPS dengan IP Publik (Certbot / Let's Encrypt)
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d domain-anda.com -d www.domain-anda.com
```
Verifikasi auto-renewal:
```bash
sudo certbot renew --dry-run
```

### Opsi B: Server Lokal / Home Server di Balik NAT (Cloudflare Tunnel)
Jika server tidak memiliki IP publik:
1. Install `cloudflared` sesuai dokumentasi resmi Cloudflare.
2. Login & buat tunnel:
   ```bash
   cloudflared tunnel login
   cloudflared tunnel create web-porto
   ```
3. Arahkan Public Hostname (`domain-anda.com`) ke `http://127.0.0.1:80` (Nginx).
4. Jalankan `cloudflared` sebagai service (`sudo cloudflared service install`).
5. Pastikan `CORS_ORIGIN=https://domain-anda.com` pada `backend/.env`.

---

## 5. Setup Backup Otomatis Harian (Cronjob)
Script `deploy/backup.sh` mengarsipkan seluruh `DATA_DIR` (`/var/lib/web_porto`) ke `/var/backups/web_porto/` dan otomatis menghapus arsip lebih lama dari 14 hari.

Uji manual terlebih dahulu:
```bash
/var/www/web_porto/deploy/backup.sh
```

Tambahkan ke crontab agar berjalan setiap hari pukul 02:00:
```bash
crontab -e
```
Tambahkan baris berikut:
```cron
0 2 * * * DATA_DIR=/var/lib/web_porto BACKUP_DIR=/var/backups/web_porto /var/www/web_porto/deploy/backup.sh >> /var/log/pm2/backup.log 2>&1
```

---

## 6. Prosedur Update / Re-deploy Rutin
Setiap kali ada update kode baru di GitHub, cukup jalankan di server:
```bash
/var/www/web_porto/deploy/deploy.sh
```
Script ini akan otomatis melakukan `git pull`, build ulang `frontend/dist`, install dependency production backend, `pm2 reload`, dan mengecek `GET /api/health` tanpa menyentuh data di `/var/lib/web_porto`.
