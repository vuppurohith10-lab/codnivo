# Deploy Codenivo to `codenivo.in` (Oracle Cloud Always Free)

## 1. Create the VM (Oracle Cloud Console)
1. Sign up at https://www.oracle.com/free/ (choose **Mumbai** or **Hyderabad** as Home Region).
2. Go to **Compute → Instances → Create instance**:
   - **Image:** Ubuntu 24.04
   - **Shape:** Ampere `VM.Standard.A1.Flex` (1–2 OCPU, 6–12 GB RAM, Always Free-eligible), or AMD `VM.Standard.E2.1.Micro` (1 GB RAM) as fallback
   - **Networking:** Assign a public IPv4 address
   - **SSH key:** Download the `.key` file
3. In the instance's **Subnet → Default Security List → Add Ingress Rules**, allow:
   - `0.0.0.0/0`, TCP, port `80`
   - `0.0.0.0/0`, TCP, port `443`

## 2. Point GoDaddy DNS
In **GoDaddy → codenivo.in → DNS Records**:
- **A record:** Name `@`, Value `<YOUR_VM_PUBLIC_IP>`, TTL `600`
- **CNAME record:** Name `www`, Value `codenivo.in`, TTL `600`

Remove any conflicting parked `@` A record.

## 3. Connect Your Private GitHub Repo (Deploy Key)
SSH into the VM:
```bash
chmod 600 ~/Downloads/your-oracle-key.key
ssh -i ~/Downloads/your-oracle-key.key ubuntu@<YOUR_VM_PUBLIC_IP>
```
On the VM, generate a read-only deploy key:
```bash
ssh-keygen -t ed25519 -f ~/.ssh/codenivo_deploy -N "" -C "codenivo-vps"
cat ~/.ssh/codenivo_deploy.pub
```
Copy the printed public key and add it in GitHub:
**`vuppurohith10-lab/codenivo` → Settings → Deploy keys → Add deploy key** (leave write access unchecked).

Then clone the repo:
```bash
printf "Host github.com\n  IdentityFile ~/.ssh/codenivo_deploy\n  IdentitiesOnly yes\n" >> ~/.ssh/config
chmod 600 ~/.ssh/config
sudo mkdir -p /var/www/codenivo && sudo chown ubuntu:ubuntu /var/www/codenivo
git clone git@github.com:vuppurohith10-lab/codenivo.git /var/www/codenivo
```

## 4. Run the Setup Script
```bash
cd /var/www/codenivo
bash deploy/setup.sh
```
This installs Node 22.23+ and Caddy, adds 2 GB swap on small 1 GB VMs, builds `dist/`, creates `/var/lib/codenivo/codenivo.sqlite` and `.env`, starts `systemd` (`codenivo.service`), opens ports 80/443 in the VM firewall, and enables automatic HTTPS for `https://codenivo.in`.

## 5. Updating Later
```bash
cd /var/www/codenivo && bash deploy/update.sh
```

## 6. Optional: Google Sign-In & Forgot-Password Email
Edit `/var/www/codenivo/.env` (keep `chmod 600`), add `GOOGLE_CLIENT_ID` (with authorized origin `https://codenivo.in`) and/or `SMTP_*` values, then run:
```bash
sudo systemctl restart codenivo
```
