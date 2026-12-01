# Making Bulk Messages actually send, via mNotify

## 1. Get your mNotify credentials
Log in to your mNotify dashboard and note down:
- **API key** (Settings / API)
- **Sender ID** - this must already be registered and approved with mNotify
  (usually a short name like `CHURCHNAME`, max 11 characters). You cannot
  just type any phone number here - mNotify requires an approved Sender ID
  for bulk/quick SMS.

## 2. Add the three files from this delivery to your site's repo
Copy these into the same Git repository/folder that Netlify deploys from:
- `netlify/functions/send-sms.js`
- `netlify.toml` (if you don't already have one - if you do, just add the
  `functions = "netlify/functions"` line to your existing `[build]` section)
- The updated `Church_Management_System.html` (replaces your current copy)

## 3. Set the environment variables in Netlify
In the Netlify dashboard: **Site settings -> Environment variables -> Add a variable**
- `MNOTIFY_API_KEY` = your mNotify API key
- `MNOTIFY_SENDER_ID` = your approved mNotify Sender ID

Then trigger a new deploy (push a commit, or use "Trigger deploy" in the
Netlify UI) so the function picks up the new variables.

## 4. Test it
Open the live (Netlify) URL - not the local file - go to **Bulk Messages**,
select one recipient (maybe your own number first), write a message, and
click **Send to Selected**. Check the Message Log underneath: it will say
**Sent**, or **Failed** with the reason underneath if something's wrong
(usually a missing/incorrect env var, or a Sender ID that isn't approved
yet).

## Notes
- This only works when the page is served from your Netlify site - opening
  the HTML file directly from your computer will always show "Failed" for
  this step, since there's no serverless function to call.
- Phone numbers stored as `024xxxxxxx` are converted automatically; no need
  to re-enter them as `+233...`.
- The API key and Sender ID never reach the browser - they live only in
  Netlify's environment variables and inside the function that runs on
  Netlify's servers.
