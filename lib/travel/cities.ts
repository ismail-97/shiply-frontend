/** Cities are stored as typed; these are the ones whose other spelling is known. */
const CITIES: [string, string][] = [
  ["Istanbul", "اسطنبول"],
  ["Cairo", "القاهرة"],
  ["Alexandria", "الإسكندرية"],
  ["Giza", "الجيزة"],
  ["Antalya", "أنطاليا"],
  ["Ankara", "أنقرة"],
  ["Izmir", "إزمير"],
  ["Bursa", "بورصة"],
  ["Adana", "أضنة"],
  ["Trabzon", "طرابزون"],
  ["Gaziantep", "غازي عنتاب"],
  ["Hurghada", "الغردقة"],
  ["Sharm El Sheikh", "شرم الشيخ"],
  ["Luxor", "الأقصر"],
  ["Aswan", "أسوان"],
];

// Hamza on the first alef is often left out when typing.
const key = (name: string) => name.trim().toLowerCase().replace(/[أإآ]/g, "ا");

export function cityName(city: string, lang: string) {
  const found = CITIES.find((names) => names.some((n) => key(n) === key(city)));
  return found ? found[lang.startsWith("ar") ? 1 : 0] : city;
}
