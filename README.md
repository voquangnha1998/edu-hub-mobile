# AI Study Room Mobile

Expo mobile shell for testing the AI Study Room web app on a physical iPhone.

## Local iPhone Testing

1. Connect the iPhone and development computer to the same Wi-Fi network.

2. Start the web app on the development computer and make sure it is reachable from the LAN.

3. Set the mobile web URL in `.env` to the development computer LAN address:

   ```env
   EXPO_PUBLIC_WEB_APP_URL=http://192.168.x.x:3000
   ```

   Do not use `localhost` for physical iPhone testing. On the iPhone, `localhost` points to the phone, not the development computer.

4. Confirm Supabase environment variables are set:

   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

5. Start Expo in LAN mode:

   ```bash
   npm run start:lan -- --clear
   ```

6. Open Expo Go on the iPhone and scan the QR code.

7. Verify:

   - App launches on the physical iPhone.
   - WebView loads the local web app.
   - Login opens native Google OAuth.
   - Navigation works after login.
   - Upload flow opens and can be exercised.
   - Offline screen appears when Wi-Fi/mobile data is disabled.
   - WebView reloads when connectivity returns.
   - Pull-to-refresh reloads without losing the session.

## Supabase OAuth Redirect

Supabase Authentication redirect URLs must include:

```text
aistudyroom://auth/callback
```

## Mobile QA

Before starting the next mobile phase, run the checklist in:

```text
MOBILE_QA_CHECKLIST.md
```
