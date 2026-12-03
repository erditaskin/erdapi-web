export const copy = {
  apps: "Uygulamalar",
  app: "Uygulama",
  users: "Kullanıcılar",
  sessions: "Oturumlar",
  saves: "Kayıtlar",
  error: "Uygulamalar yüklenemedi.",
  retry: "Tekrar dene",
  loading: "Yükleniyor…",
  search: "Tabloda ara",
  id: "Kimlik",
  name: "Ad",
  email: "E-posta",
  account: "Hesap türü",
  owner: "Kullanıcı kimliği",
  status: "Durum",
  created: "Oluşturulma",
  seen: "Son görülme",
  expires: "Bitiş",
  updated: "Son güncelleme",
  revision: "Revizyon",
  detail: "Kaydı görüntüle",
  detailsError: "Kayıt yüklenemedi.",
};

const statuses: Record<string, string> = {
  active: "Aktif",
  deleted: "Silinmiş",
  deleting: "Siliniyor",
  valid: "Geçerli",
  expired: "Süresi dolmuş",
  revoked: "İptal edilmiş",
  inactive: "Pasif",
  guest: "Misafir",
  registered: "Kayıtlı",
};
export const statusLabel = (value: string | null | undefined) =>
  value ? (statuses[value] ?? value) : "—";

const dates = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  dateStyle: "short",
  timeStyle: "short",
});
export const dateLabel = (value: string | null) =>
  value ? dates.format(new Date(value)) : "—";
