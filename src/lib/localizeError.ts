/**
 * Translates technical Supabase / network error messages into Arabic when the UI is in Arabic,
 * or returns clean English messages when in English.
 */
export function localizeErrorMessage(error: unknown, isRtl: boolean, fallbackAr?: string, fallbackEn?: string): string {
  const raw =
    typeof error === "string"
      ? error
      : (error as { message?: string; error_description?: string } | null)?.message ||
        (error as { error_description?: string } | null)?.error_description ||
        "";

  const msg = raw.trim();
  const lower = msg.toLowerCase();

  if (!isRtl) {
    return msg || fallbackEn || "An unexpected error occurred. Please try again.";
  }

  // Arabic translations for common Supabase & network errors
  const secondsMatch = msg.match(/after\s+(\d+)\s+seconds?/i);
  if (lower.includes("security purposes") && secondsMatch) {
    return `لأسباب أمنية، يمكنك إعادة طلب التسجيل بعد ${secondsMatch[1]} ثانية.`;
  }

  if (lower.includes("user already registered") || lower.includes("already been registered") || lower.includes("already exists")) {
    return "هذا البريد الإلكتروني مسجل بالفعل. يمكنك تسجيل الدخول أو استخدام بريد آخر.";
  }

  if (lower.includes("invalid login credentials") || lower.includes("invalid credentials")) {
    return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  }

  if (lower.includes("email not confirmed") || lower.includes("not confirmed")) {
    return "يرجى تأكيد بريدك الإلكتروني أولاً عبر الرابط المرسل إليك.";
  }

  if (lower.includes("failed to fetch") || lower.includes("networkerror") || lower.includes("network request failed")) {
    return "تعذر الاتصال بالخادم. يرجى التحقق من اتصالك بالإنترنت والمحاولة مجدداً.";
  }

  if (lower.includes("password should be at least") || lower.includes("weak password")) {
    return "يجب ألا تقل كلمة المرور عن 8 أحرف وتشمل أرقاماً وحروفاً ورموزاً.";
  }

  if (lower.includes("rate limit") || lower.includes("too many requests") || lower.includes("over_email_send_rate_limit")) {
    return "تم إرسال عدة طلبات متتالية. يرجى الانتظار دقيقة ثم المحاولة مجدداً.";
  }

  if (lower.includes("token has expired") || lower.includes("otp_expired") || lower.includes("invalid otp") || lower.includes("invalid token")) {
    return "كود التحقق غير صحيح أو انتهت صلاحيته. اطلب كوداً جديداً وحاول مرة أخرى.";
  }

  if (lower.includes("signup is disabled") || lower.includes("signups not allowed")) {
    return "إنشاء الحسابات متوقف مؤقتاً. يرجى المحاولة لاحقاً.";
  }

  if (lower.includes("could not find") || lower.includes("schema cache") || lower.includes("row-level security")) {
    return "حدث تعارض مؤقت أثناء حفظ البيانات. يرجى المحاولة مرة أخرى.";
  }

  // If the message already contains Arabic characters, return it as-is
  if (/[\u0600-\u06FF]/.test(msg)) {
    return msg;
  }

  return fallbackAr || "حدث خطأ غير متوقع. يرجى التحقق من البيانات والمحاولة مجدداً.";
}
