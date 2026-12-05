# Prowesstics link preview for Google Chat

Google Chat shows preview cards only for Google's own services and for links that a
Chat app has registered. This folder is that Chat app. Once it is set up, pasting
`https://harish-e-g.github.io/prowesstics-solution-portal/` in any Chat space or DM shows
the Prowesstics thumbnail card automatically. WhatsApp, LinkedIn, Slack, Teams, iMessage,
Telegram, Facebook and X already read the portal's own preview tags and need nothing.

## One-time setup (about 15 minutes, needs a Workspace admin for the last step)

1. **Apps Script project.** Go to script.google.com, New project, name it
   "Prowesstics Link Preview". Replace `Code.gs` with the file in this folder. In Project
   Settings tick "Show appsscript.json", and replace it with the file here.
2. **Google Cloud project.** In console.cloud.google.com create a project (or use an
   existing one). Note its project number. In Apps Script, Project Settings, Google Cloud
   Platform project, Change project, paste that number.
3. **Deployment ID.** In Apps Script choose Deploy, Test deployments, and copy the
   **Head deployment ID**.
4. **Chat API.** In the Cloud project enable "Google Chat API". Open its Configuration tab:
   - App name: Prowesstics. Avatar URL:
     `https://harish-e-g.github.io/prowesstics-solution-portal/img/icon-192.png`.
     Description: Prowesstics link previews.
   - Functionality: tick "Join spaces and group conversations".
   - Connection settings: "Apps Script", paste the deployment ID.
   - **Link previews:** Add a trigger. Name: Portal. Host pattern: `harish-e-g.github.io`.
     Path prefix: `prowesstics-solution-portal`.
   - Visibility: your Prowesstics domain. Save.
5. **Install for everyone.** In admin.google.com, Apps, Google Workspace Marketplace apps,
   or Apps, Google Workspace, Google Chat, Chat apps: allow and install "Prowesstics"
   for the organisation. (Without the admin step each person can add the app themselves
   from Chat, New chat, Find apps.)

After this, a posted portal link gets the card a second or two after sending.
