# Chicago 2027 Strava mileage

The Bookies page plots Ben's and Hamish's cumulative daily running miles for 2026 and 2027. Each runner must authorize their own Strava account. The integration requests read access only and stores OAuth tokens in private Supabase tables; the public charts expose daily running distances for both years.

The weekly sync refreshes the daily charts for both years. It updates each runner's official 2027 training total only after `CHICAGO_RACE_DATE` is configured.

## One-time setup

1. Go to <https://www.strava.com/settings/api> and sign in to the Strava account that will own the API application. On the **My API Application** page, fill in the form like this:

   - **Application Name:** `Chicago 2027 Mileage`
   - **Category:** `Social Motivation` is fine
   - **Club:** leave unselected
   - **Website:** `https://hamishlow.org/chicago2027/`
   - **Application Description:** `Reads running activity distances, with the athlete's permission, to show cumulative mileage for the Chicago 2027 marathon training challenge.`
   - **Authorization Callback Domain:** enter exactly:

   `wxadpuqutnzxtlvimfve.supabase.co`

   Do not add `https://`, a slash/path, or `.com`. The domain really ends in `.supabase.co`; Strava's callback field takes only the host name. Agree to Strava's API Agreement and click **Create**. Keep the resulting **Client ID** and **Client Secret** for step 3; do not share the secret in chat.

2. Run or re-run `chicago2027-bets.sql` in the Chicago2027 Supabase project's SQL Editor. The script creates/updates the private token and OAuth state tables, expands the public daily mileage table to accept 2027 records, and updates the service-only functions.

3. Configure the function secrets, then deploy the function:

   **Add the secrets in the Supabase Dashboard**

   1. Open the [Chicago2027 Edge Function secrets page](https://supabase.com/dashboard/project/wxadpuqutnzxtlvimfve/functions/secrets).
   2. Add these four **Name / Value** entries, then click **Save**:

      | Name | Value |
      | --- | --- |
      | `CHICAGO_STRAVA_CLIENT_ID` | Client ID shown on Strava's **My API Application** page |
      | `CHICAGO_STRAVA_CLIENT_SECRET` | Client Secret shown on that Strava page |
      | `CHICAGO_STRAVA_CONNECT_SECRET` | A new random password you create |
      | `CHICAGO_STRAVA_SYNC_SECRET` | A different new random password |

      To make each random password, open a PowerShell terminal and run `[guid]::NewGuid().ToString("N")` twice, once for each secret. Save the two outputs somewhere private (such as a password manager). The connect password is used in step 4; the sync password is also added to GitHub in step 5. Never put these values in the website, source files, or this chat.

   **Deploy the function from the VS Code terminal**

   The Supabase CLI is a command-line tool; these commands go in VS Code's **Terminal → New Terminal**, not in Supabase's SQL Editor. The terminal must be at the repository root, `hamishlow.github.io` (the folder containing `supabase`).

   First check whether the CLI is installed:

   ```powershell
   supabase --version
   ```

   If PowerShell says `supabase` is not recognized, install Scoop from a **regular (not administrator) PowerShell** window. If asked to change the execution policy, confirm with `Y`:

   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   Invoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression
   ```

   Then install the Supabase CLI:

   ```powershell
   scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
   scoop install supabase
   supabase --version
   ```

   Once a version number appears, return to the VS Code terminal at the repository root and run these commands one at a time:

   ```powershell
   supabase login
   supabase link --project-ref wxadpuqutnzxtlvimfve

   supabase functions deploy chicago-strava
   ```

   For `supabase login`, create a Supabase personal access token at <https://supabase.com/dashboard/account/tokens> if you do not already have one. Paste it into the terminal prompt; this is a Supabase login token, not a Strava secret. If `supabase link` asks for a database password, use the Chicago2027 project's database password from Supabase—not either Strava password. A successful last command reports that `chicago-strava` was deployed to project `wxadpuqutnzxtlvimfve`.

   Once deployment succeeds, continue to step 4 to connect Ben's and Hamish's Strava accounts. Do not put the random passwords into these CLI commands.

4. Start OAuth separately for Ben and Hamish. Enter the connect secret at the prompt. Open the returned Strava authorization URL while signed into the matching runner's Strava account, approve `activity:read_all`, and wait for the browser to return to the Bookies page before starting the other account:

   ```powershell
   $connectSecret = Read-Host "Enter CHICAGO_STRAVA_CONNECT_SECRET"
   $runner = "Ben"
   $auth = Invoke-RestMethod -Method Post `
     -Uri "https://wxadpuqutnzxtlvimfve.supabase.co/functions/v1/chicago-strava?action=start" `
     -Headers @{ "x-connect-secret" = $connectSecret } `
     -ContentType "application/json" `
     -Body (@{ runner = $runner } | ConvertTo-Json)
   Start-Process $auth.authorization_url
   ```

   Repeat with `$runner = "Hamish"` and authorize with Hamish's Strava account.

5. Add a GitHub Actions repository secret named `CHICAGO_STRAVA_SYNC_SECRET` with the same value configured in Supabase. To test one account before both are connected, run **Chicago Strava mileage sync** manually from the Actions tab and choose that runner (for example, **Hamish**). Once both accounts are authorized, choose **both** to sync both runners. Scheduled weekly runs sync both accounts every Monday at 1:00 a.m. CST (07:00 UTC) and will report an error if either is missing.

6. Before the 2027 mileage competition begins, set the official race date in the Supabase Edge Function secrets as `CHICAGO_RACE_DATE=YYYY-MM-DD`. Until it is set, syncs still populate the 2027 daily chart but do not change the official competition totals. Once set, 2027 totals include runs from 1 January up to but not including race day.

   Add `CHICAGO_RACE_DATE` with the confirmed date as its value on the same Supabase **Edge Function secrets** page, then click **Save**.

The function sums `Run`, `TrailRun`, and `VirtualRun` distances in miles. Both yearly graphs are cumulative by local activity date; the 2027 graph shows a point for each day with recorded running miles, joining successive points and extending the latest total horizontally through today. Its y-axis auto-scales, and its x-axis covers at least one month, all recorded runs and four weeks beyond today. The 2027 chart data is refreshed by the weekly sync after the SQL and function updates above are applied. The integration does not publish activity names, routes, or locations. Tokens and refresh tokens remain server-side.
