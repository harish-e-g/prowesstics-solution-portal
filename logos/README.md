# Client logos

This folder holds confirmed client logo files for the "Trusted by" strip on the portal.

It is intentionally empty. No name or logo has been added by anyone but Harish.

## How to add a client

1. Drop the logo file here, for example `logos/acme.png` (SVG or a trimmed PNG on transparent
   background, around 28 px tall looks right).
2. Add an entry to the `CLIENTS` array near the top of `app.js`:

   ```js
   const CLIENTS = [
     { name: 'Acme Industries', file: 'acme.png' },
   ];
   ```

The "Trusted by" strip appears automatically once the array has at least one entry, and stays hidden
while it is empty.

## Rules

- Only names Harish has confirmed as consenting clients. **Poclain is a prospect and must not appear.**
- Names mentioned as possibilities, to confirm with Harish one by one before use: Sujan ContiTech,
  Rane, Webasto, Hyundai, Ford, MAHLE, K-Indev, L&T, RRTS.
