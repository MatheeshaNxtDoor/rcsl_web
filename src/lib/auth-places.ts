export interface AuthPlace {
  id: string;
  src: string;
  name: Record<string, string>;
}

export const AUTH_PLACES: AuthPlace[] = [
  {
    id: "ella",
    src: "/images/otherimgs/ella.jpg",
    name: {
      en: "9 Arch Bridge Ella, Sri Lanka",
      fr: "Pont aux 9 Arches, Ella, Sri Lanka",
      ru: "Девятиарочный мост, Элла, Шри-Ланка",
    },
  },
  {
    id: "galle",
    src: "/images/otherimgs/galle.jpg",
    name: {
      en: "Galle Fort, Galle, Sri Lanka",
      fr: "Fort de Galle, Galle, Sri Lanka",
      ru: "Форт Галле, Галле, Шри-Ланка",
    },
  },
  {
    id: "mirissa",
    src: "/images/otherimgs/mirissa.jpg",
    name: {
      en: "Mirissa Beach, Sri Lanka",
      fr: "Plage de Mirissa, Sri Lanka",
      ru: "Пляж Мирисса, Шри-Ланка",
    },
  },
  {
    id: "nuwara-eliya",
    src: "/images/otherimgs/nuwara-eliya.jpg",
    name: {
      en: "Nuwara Eliya, Sri Lanka",
      fr: "Nuwara Eliya, Sri Lanka",
      ru: "Нувара-Элия, Шри-Ланка",
    },
  },
  {
    id: "sigiriya",
    src: "/images/otherimgs/sigiriya.jpg",
    name: {
      en: "Sigiriya, Dambulla, Sri Lanka",
      fr: "Sigiriya, Dambulla, Sri Lanka",
      ru: "Сигирия, Дамбулла, Шри-Ланка",
    },
  },
  {
    id: "yala",
    src: "/images/otherimgs/yala.jpg",
    name: {
      en: "Yala National Park, Hambanthota, Sri Lanka",
      fr: "Parc national de Yala, Hambantota, Sri Lanka",
      ru: "Национальный парк Яла, Хамбантота, Шри-Ланка",
    },
  },
];

export function getRandomAuthPlace(): AuthPlace {
  const index = Math.floor(Math.random() * AUTH_PLACES.length);
  return AUTH_PLACES[index];
}

export function getLocalizedPlaceName(place: AuthPlace, locale: string = "en"): string {
  return place.name[locale] || place.name["en"] || Object.values(place.name)[0] || "";
}
