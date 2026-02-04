# Guía de Configuración de Cloudflare Tunnels

Cloudflare Tunnel proporciona una forma segura de conectar tu entorno local a la red de Cloudflare sin abrir puertos entrantes públicos.

## 1. Requisitos Previos
- Una cuenta de Cloudflare.
- Un dominio registrado en Cloudflare.
- `cloudflared` instalado en tu máquina.

## 2. Configuración del Túnel
1. **Iniciar sesión en Cloudflare**:
   ```bash
   cloudflared tunnel login
   ```
2. **Crear un túnel**:
   ```bash
   cloudflared tunnel create aura-tunnel
   ```
   Toma nota del ID del túnel generado.

3. **Configurar el túnel**:
   Crea un archivo `config.yml`:
   ```yaml
   url: http://localhost:4321
   tunnel: <ID-del-Túnel>
   credentials-file: /ruta/a/credentials.json

   ingress:
     - hostname: aura.tudominio.com
       service: http://localhost:4321
     - service: http_status:404
   ```

4. **Asignar un CNAME**:
   ```bash
   cloudflared tunnel route dns aura-tunnel aura.tudominio.com
   ```

5. **Ejecutar el túnel**:
   ```bash
   cloudflared tunnel run aura-tunnel
   ```

## 3. Alternativa (Gestión Remota)
También puedes usar el **Dashboard de Zero Trust**:
1. Navega a **Networks > Tunnels**.
2. Crea un nuevo túnel y selecciona tu entorno.
3. Sigue las instrucciones para instalar el conector.
4. Añade un "Public Hostname" apuntando a `http://localhost:4321`.
