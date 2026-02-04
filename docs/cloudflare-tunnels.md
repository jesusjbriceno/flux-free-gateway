# Cloudflare Tunnels Configuration Guide

Cloudflare Tunnel provides a secure way to connect your local environment to the Cloudflare network without opening public inbound ports.

## 1. Prerequisites
- A Cloudflare account.
- A registered domain on Cloudflare.
- `cloudflared` installed on your machine.

## 2. Setting up the Tunnel
1. **Login to Cloudflare**:
   ```bash
   cloudflared tunnel login
   ```
2. **Create a Tunnel**:
   ```bash
   cloudflared tunnel create aura-tunnel
   ```
   Note the Tunnel ID generated.

3. **Configure the Tunnel**:
   Create a `config.yml` file:
   ```yaml
   url: http://localhost:4321
   tunnel: <Tunnel-ID>
   credentials-file: /path/to/credentials.json

   ingress:
     - hostname: aura.yourdomain.com
       service: http://localhost:4321
     - service: http_status:404
   ```

4. **Assign a CNAME**:
   ```bash
   cloudflared tunnel route dns aura-tunnel aura.yourdomain.com
   ```

5. **Run the Tunnel**:
   ```bash
   cloudflared tunnel run aura-tunnel
   ```

## 3. Alternative (Remote Management)
You can also use the **Zero Trust Dashboard**:
1. Navigate to **Networks > Tunnels**.
2. Create a new tunnel and select your environment.
3. Follow the instructions to install the connector.
4. Add a public hostname pointing to `http://localhost:4321`.
