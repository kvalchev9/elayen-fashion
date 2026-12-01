# ELAYEN Fashion

Online fashion store built with Next.js 16, React, Prisma and PostgreSQL.

## Local development

Requirements: Node.js 22+ and PostgreSQL.

\`\`\`bash
npm ci
cp .env.example .env.local
npx prisma migrate deploy
npm run dev
\`\`\`

Open http://localhost:3000.

## Environment variables

Set these in Vercel Project Settings → Environment Variables. Use different databases for Preview and Production. Never commit real values or paste secrets into chat.

| Variable | Required | Purpose |
| --- | --- | --- |
| \`DATABASE_URL\` | Yes | PostgreSQL connection string for the deployment environment |
| \`ADMIN_PASSWORD\` | Yes | Strong admin login password |
| \`ADMIN_SESSION_SECRET\` | Yes | Random secret, at least 32 characters, used to sign admin sessions |
| \`CLOUDINARY_CLOUD_NAME\` | Yes | Cloudinary cloud name for product photos |
| \`CLOUDINARY_API_KEY\` | Yes | Cloudinary API key |
| \`CLOUDINARY_API_SECRET\` | Yes | Cloudinary API secret; server-side only |
| \`EMAIL_USER\` | Yes for email | Store mailbox / SMTP username and notification recipient |
| \`EMAIL_PASS\` | Yes for email | Mailbox password or provider app password |
| \`SMTP_HOST\` | Optional | Defaults to \`mail.elayen.eu\` |
| \`SMTP_PORT\` | Optional | Defaults to \`465\` |
| \`SMTP_SECURE\` | Optional | Defaults to \`true\` for port 465 |

Generate the admin session secret locally with:

\`\`\`bash
openssl rand -base64 48
\`\`\`

Do not reuse the example CI values in a real environment.

## Database migrations

Migrations are stored in \`prisma/migrations\`. CI runs \`npx prisma migrate deploy\` against a temporary PostgreSQL database before linting, type checking and building.

Before production release, configure a dedicated Production PostgreSQL database and apply migrations to it with:

\`\`\`bash
npx prisma migrate deploy
\`\`\`

Preview deployments should use a separate Preview database, not the live Production database.

## Vercel deployment

1. Import the GitHub repository \`kvalchev9/elayen-fashion\` into Vercel.
2. Select the \`main\` branch for Production deployments.
3. Add the environment variables above to the correct Vercel environments.
4. Configure the Vercel Build Command to run database migrations for the selected deployment environment and then run \`npm run build\`. Keep Preview and Production databases separate.
5. Add \`elayen.eu\` and \`www.elayen.eu\` in Vercel → Project → Settings → Domains.
6. Apply the exact DNS records Vercel displays at the domain's DNS provider. Do not copy records from another project.
7. Test a complete order, admin login, product photo upload and email delivery on the Preview deployment before switching the domain.

## Current release scope

The current checkout records orders for cash-on-delivery fulfilment. Choosing Econt or Speedy at checkout records the selected carrier and delivery type; it does not yet create a courier shipment or calculate a live courier price. Card payments and direct courier API integration require separate implementation and merchant credentials.

Before public launch, complete the store's legal information and policies using the real merchant/company details, return address, contact details, delivery fees and applicable tax information.
