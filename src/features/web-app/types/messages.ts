export type SupabaseSessionMessage = {
  access_token: string;
  refresh_token: string;
  type: 'SUPABASE_SESSION';
};

export type SupabaseSignedOutMessage = {
  type: 'SUPABASE_SIGNED_OUT';
};

export type WebAppMessage = SupabaseSessionMessage | SupabaseSignedOutMessage;

export type WebViewNativeLoginPressedMessage = {
  type: 'NATIVE_GOOGLE_LOGIN_PRESSED';
};

export type WebViewToExpoMessage = WebViewNativeLoginPressedMessage;
