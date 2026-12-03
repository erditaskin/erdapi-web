import { AuthError } from "../data/auth";

export const authCopy = {
  workspace: "Oyun yönetim paneli",
  emailStep: "Giriş için e-posta doğrulaması gerekir.",
  showPassword: "Parolayı göster",
  hidePassword: "Parolayı gizle",
  processing: "İşleniyor…",
  username: "Kullanıcı adı",
  password: "Parola",
  signIn: "Giriş yap",
  verify: "Kodu doğrula",
  code: "E-posta kodu",
  codeHint: "E-postana gönderilen 4 haneli kodu gir.",
  restart: "Girişe dön",
  profile: "Kullanıcı menüsü",
  logOut: "Çıkış yap",
  change: "Parola değiştir",
  current: "Mevcut parola",
  next: "Yeni parola",
  confirm: "Yeni parolayı doğrula",
  minimum: "En az 12 karakter kullan.",
  mismatch: "Yeni parolalar eşleşmiyor.",
  changed: "Parola değiştirildi. Yeni parolanla tekrar giriş yap.",
  retry: "Tekrar dene",
  loading: "Oturum kontrol ediliyor…",
  unavailable: "İşlem tamamlanamadı. Tekrar dene.",
};

const errors: Record<string, string> = {
  invalid_credentials: "Kullanıcı adı veya parola hatalı.",
  invalid_code: "Kod yanlış, süresi dolmuş veya kullanım hakkı kalmamış.",
  invalid_password:
    "Yeni parola en az 12 karakter olmalı ve mevcut paroladan farklı olmalı.",
  invalid_input: "Alanları kontrol et.",
  rate_limited: "Biraz bekleyip tekrar dene.",
  login_disabled: "E-posta doğrulaması henüz açılmadı.",
  email_unavailable: "Giriş kodu gönderilemedi. Tekrar dene.",
};

export const authError = (error: unknown) =>
  error instanceof AuthError
    ? (errors[error.code] ?? authCopy.unavailable)
    : authCopy.unavailable;
