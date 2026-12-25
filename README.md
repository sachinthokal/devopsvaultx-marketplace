# DevOpsVaultX Marketplace

A zero-backend, static Software Marketplace web application for **DevOpsVaultX** (`marketplace.devopsvaultx.com`), built with HTML, Tailwind CSS (CDN), and vanilla JavaScript, deployed automatically to GitHub Pages with DevSecOps checks via GitHub Actions.

## Repository Structure

```text
dvx-marketplace/
├── .github/
│   └── workflows/
│       └── ci-cd.yml        # Sequential CI/CD: validate -> security-scan -> deploy -> summary
├── assets/
│   └── app.js               # Dynamic catalog rendering, search, filtering, and CTA links
├── data/
│   └── products.json        # Store configuration (WhatsApp/email/brand) & software catalog
├── .gitignore               # OS, IDE, .env*, and node_modules exclusions
├── CNAME                    # Custom domain: marketplace.devopsvaultx.com
├── index.html               # Dark-mode responsive storefront UI
├── README.md                # Documentation
└── SECURITY.md              # Vulnerability reporting policy for devopsvaultx.com
```

## Configuration & Managing Listings

All store settings and software products live in `data/products.json`. You do **not** need to edit `index.html` or `assets/app.js` to update contact details or manage products.

### 1. Replace Placeholder Contact Details

Before going live, update the `config` block in `data/products.json`:

```json
"config": {
  "brandName": "DevOpsVaultX Marketplace",
  "tagline": "Production-grade DevOps utilities, browser extensions, and automation tools built for speed.",
  "whatsappNumber": "91XXXXXXXXXX",
  "email": "support@devopsvaultx.com"
}
```

- `whatsappNumber`: Enter your WhatsApp number in international format **without** `+` or spaces (e.g., `919876543210`).
- `email`: Enter your support/sales email address.

### 2. Add or Update a Software Listing

Add a new object inside the `"products"` array in `data/products.json`:

```json
{
  "id": "my-new-tool",
  "title": "My New Tool",
  "category": "Scripts",
  "badge": "New",
  "description": "Short summary of what the software does.",
  "price": "$25",
  "billing": "One-time",
  "features": [
    "Feature one",
    "Feature two"
  ]
}
```

- Supported categories: `DevOps Utility`, `Chrome Extension`, `Web App`, `Scripts` (or add new ones to the `"categories"` array).
- Billing examples: `"One-time"`, `"Per Year"`.

## Local Preview & Building `dist/`

Run the storefront locally with the included Python app (`app.py`):

```bash
python3 app.py
```

Then open `http://127.0.0.1:8080`.

To build the clean production `dist/` folder (also run automatically by GitHub Actions before deploying to Pages):

```bash
python3 app.py build
```

## Git Push Workflow

After editing `data/products.json` or any site files, validate and push to `main`:

```bash
git add .
git commit -m "Update software catalog"
git push -u origin main
```

Pushing to `main` automatically triggers the `validate-and-scan` and `deploy` jobs in `.github/workflows/ci-cd.yml`.

## GitHub Pages Setup

1. Push this repository to `git@github.com:sachinthokal/dvx-marketplace.git`.
2. In your GitHub repository, go to **Settings -> Pages**.
3. Under **Build and deployment -> Source**, select **GitHub Actions**.
4. After the first successful workflow run on `main`, verify that the custom domain `marketplace.devopsvaultx.com` appears under **Custom domain** (read from `CNAME`) and enable **Enforce HTTPS**.

## Cloudflare DNS CNAME Setup

In your Cloudflare DNS dashboard for `devopsvaultx.com`:

| Type  | Name          | Target                    | Proxy Status           |
|-------|---------------|---------------------------|------------------------|
| CNAME | `marketplace` | `sachinthokal.github.io`  | DNS only (or Proxied*) |

> \*Tip: Use **DNS only** (grey cloud) while GitHub Pages provisions the TLS certificate for `marketplace.devopsvaultx.com`, then switch to **Proxied** (orange cloud) with SSL/TLS mode set to **Full (strict)** if desired.
