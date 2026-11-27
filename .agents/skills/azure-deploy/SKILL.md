---
name: azure-deploy
description: Build, push, deploy, or check the health of the Smart Todo full-stack application on Azure Container Apps. Use when deploying frontend/backend changes, inspecting container logs, verifying revisions, or troubleshooting deployment issues.
---

# Azure Container Apps Deployment — Smart Todo

Deploy and verify the Smart Todo full-stack application (frontend + backend unified image) on Azure Container Apps.

## Architecture Context

- **Resource Group:** `rg-camp-azure-01`
- **Region:** `Southeast Asia`
- **Container Apps Environment:** `managedEnvironment-rgcampazure01-950e`
- **Container App Name:** `app-todo-api-01`
- **Azure Container Registry (ACR):** `caaff190caa2acr.azurecr.io`
- **Production URL:** `https://app-todo-api-01.orangeplant-6ae0cf94.southeastasia.azurecontainerapps.io`
- **Docker Context:** The root of the repository is used as the build context. The Dockerfile compiles the frontend and packages the backend in one image.

---

## Deployment Workflow (Local Docker + Azure CLI)

### 1. Prerequisites Check
1. Ensure Docker Desktop is running:
   ```powershell
   docker info --format '{{.ServerVersion}}'
   ```
2. Verify Azure CLI login:
   ```powershell
   az account show --query '{subscription:name, user:user.name}' -o table
   ```
3. Authenticate with ACR:
   ```powershell
   az acr login --name caaff190caa2acr
   ```

### 2. Build Container Image
Always build from the **repository root** so Docker has access to both `frontend/` and `backend/`:
```powershell
# Set an incremental or SHA-based tag
$TAG = "v" + (Get-Date -Format "yyyyMMdd-HHmm")
docker build --platform linux/amd64 -t caaff190caa2acr.azurecr.io/smart-todo-api:$TAG -f backend/Dockerfile .
```

### 3. Push Image to ACR
```powershell
docker push caaff190caa2acr.azurecr.io/smart-todo-api:$TAG
```

### 4. Deploy Revision to Container App
Update the container app to run the new image on target port 3000:
```powershell
az containerapp update `
  --name app-todo-api-01 `
  --resource-group rg-camp-azure-01 `
  --image caaff190caa2acr.azurecr.io/smart-todo-api:$TAG
```

---

## Post-Deployment Verification

Run this quick check suite:

1. **Check Revision Status:**
   ```powershell
   az containerapp show -n app-todo-api-01 -g rg-camp-azure-01 --query '{revision:properties.latestRevisionName, ready:properties.latestReadyRevisionName, image:properties.template.containers[0].image, fqdn:properties.configuration.ingress.fqdn, port:properties.configuration.ingress.targetPort}' -o json
   ```

2. **Verify Health Endpoints:**
   ```powershell
   # Health check (must return HTTP 200 {"success":true})
   Invoke-RestMethod -Uri "https://app-todo-api-01.orangeplant-6ae0cf94.southeastasia.azurecontainerapps.io/health"
   Invoke-RestMethod -Uri "https://app-todo-api-01.orangeplant-6ae0cf94.southeastasia.azurecontainerapps.io/api/health"
   ```

3. **Check Container Logs:**
   ```powershell
   az containerapp logs show -n app-todo-api-01 -g rg-camp-azure-01 --type console --tail 50
   ```

4. **Verify Frontend Loading:**
   Open `https://app-todo-api-01.orangeplant-6ae0cf94.southeastasia.azurecontainerapps.io` in the browser, log in, and press F5. Ensure session cookie persists and the task list loads correctly.

---

## Important Safety & Secrets Guidelines

- **Never Print Secrets:** Do not echo or log `DB_PASSWORD`, `AUTH_TOKEN_SECRET`, or SMTP credentials.
- **Do Not Recreate Auth Secret:** Do not regenerate `AUTH_TOKEN_SECRET` unless intended; doing so invalidates all active user sessions.
- **Reference Doc:** Detailed configuration history is documented in `AZURE-DEPLOYMENT-HANDOFF.md`.
