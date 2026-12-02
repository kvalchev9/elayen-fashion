# ELAYEN free backup

The scheduled GitHub Actions workflow exports the PostgreSQL database and downloads every Vercel Blob object once per day. The resulting archive is stored as a GitHub Actions artifact for 30 days.

## Required repository secrets

In GitHub: Settings -> Secrets and variables -> Actions -> New repository secret.

Add these two secrets (use the values from the Vercel project's Production environment; never commit them to the repository):

- `BACKUP_DATABASE_URL`: the production `DATABASE_URL` connection string.
- `BACKUP_BLOB_READ_WRITE_TOKEN`: the Vercel Blob read-write token for the ELAYEN image store.
- `BACKUP_ENCRYPTION_KEY`: a long, unique passphrase generated and saved in a password manager. The archive is encrypted with GPG AES-256 before upload.

This repository is public. **Never upload an unencrypted database dump or archive here.** The workflow uploads only the encrypted `.gpg` archive. Keep the encryption passphrase safe: without it, the backup cannot be restored.

Do not paste any of these values into chat, issues, or source files.

## Run and restore

After adding the secrets, open Actions -> Daily store backup -> Run workflow. Confirm the run succeeds and that the artifact `elayen-backup-...` appears.

The archive contains:
- `database/elayen.dump`: PostgreSQL custom-format dump (restore with `pg_restore`).
- `blob/`: downloaded product images, preserving their Blob pathnames.
- `blob-manifest.json` and `SHA256SUMS`: inventory and integrity checks.

Download the artifact to a trusted location. GitHub artifacts expire after 30 days; download important copies periodically to a separate computer or external drive. GitHub Actions usage and artifact storage are subject to GitHub's free-plan quotas.
