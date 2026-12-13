/**
 * Bundled Russian city directory for cold-chain shipping from Vorkuta.
 * Postal index is a representative index for the city (prefix area);
 * ETA is the air/rail cold-chain transit window used by the calculator.
 * When DADATA_API_KEY is set, checkout upgrades to live DaData suggestions.
 */
export interface CityInfo {
  name: string;
  region: string;
  district: string;
  postalIndex: string;
  etaMinDays: number;
  etaMaxDays: number;
}

export const CITIES: CityInfo[] = [
  { name: "Воркута", region: "Коми", district: "Северо-Западный", postalIndex: "169900", etaMinDays: 0, etaMaxDays: 1 },
  { name: "Сыктывкар", region: "Коми", district: "Северо-Западный", postalIndex: "167000", etaMinDays: 1, etaMaxDays: 2 },
  { name: "Ухта", region: "Коми", district: "Северо-Западный", postalIndex: "169300", etaMinDays: 1, etaMaxDays: 2 },
  { name: "Печора", region: "Коми", district: "Северо-Западный", postalIndex: "169600", etaMinDays: 1, etaMaxDays: 2 },
  { name: "Инта", region: "Коми", district: "Северо-Западный", postalIndex: "169840", etaMinDays: 0, etaMaxDays: 1 },
  { name: "Усинск", region: "Коми", district: "Северо-Западный", postalIndex: "169710", etaMinDays: 1, etaMaxDays: 2 },
  { name: "Москва", region: "Москва", district: "Центральный", postalIndex: "101000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Санкт-Петербург", region: "Санкт-Петербург", district: "Северо-Западный", postalIndex: "190000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Мурманск", region: "Мурманская обл.", district: "Северо-Западный", postalIndex: "183000", etaMinDays: 2, etaMaxDays: 3 },
  { name: "Апатиты", region: "Мурманская обл.", district: "Северо-Западный", postalIndex: "184209", etaMinDays: 2, etaMaxDays: 3 },
  { name: "Кировск", region: "Мурманская обл.", district: "Северо-Западный", postalIndex: "184250", etaMinDays: 2, etaMaxDays: 3 },
  { name: "Архангельск", region: "Архангельская обл.", district: "Северо-Западный", postalIndex: "163000", etaMinDays: 3, etaMaxDays: 4 },
  { name: "Северодвинск", region: "Архангельская обл.", district: "Северо-Западный", postalIndex: "164500", etaMinDays: 3, etaMaxDays: 4 },
  { name: "Петрозаводск", region: "Карелия", district: "Северо-Западный", postalIndex: "185000", etaMinDays: 3, etaMaxDays: 4 },
  { name: "Великий Новгород", region: "Новгородская обл.", district: "Северо-Западный", postalIndex: "173000", etaMinDays: 4, etaMaxDays: 5 },
  { name: "Псков", region: "Псковская обл.", district: "Северо-Западный", postalIndex: "180000", etaMinDays: 5, etaMaxDays: 6 },
  { name: "Калининград", region: "Калининградская обл.", district: "Северо-Западный", postalIndex: "236000", etaMinDays: 6, etaMaxDays: 9 },
  { name: "Череповец", region: "Вологодская обл.", district: "Северо-Западный", postalIndex: "162600", etaMinDays: 4, etaMaxDays: 5 },
  { name: "Вологда", region: "Вологодская обл.", district: "Северо-Западный", postalIndex: "160000", etaMinDays: 4, etaMaxDays: 5 },
  { name: "Нижний Новгород", region: "Нижегородская обл.", district: "Приволжский", postalIndex: "603000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Казань", region: "Татарстан", district: "Приволжский", postalIndex: "420000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Самара", region: "Самарская обл.", district: "Приволжский", postalIndex: "443000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Уфа", region: "Башкортостан", district: "Приволжский", postalIndex: "450000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Пермь", region: "Пермский край", district: "Приволжский", postalIndex: "614000", etaMinDays: 3, etaMaxDays: 5 },
  { name: "Оренбург", region: "Оренбургская обл.", district: "Приволжский", postalIndex: "460000", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Саратов", region: "Саратовская обл.", district: "Приволжский", postalIndex: "410000", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Пенза", region: "Пензенская обл.", district: "Приволжский", postalIndex: "440000", etaMinDays: 5, etaMaxDays: 6 },
  { name: "Ульяновск", region: "Ульяновская обл.", district: "Приволжский", postalIndex: "432000", etaMinDays: 5, etaMaxDays: 6 },
  { name: "Ижевск", region: "Удмуртия", district: "Приволжский", postalIndex: "426000", etaMinDays: 4, etaMaxDays: 5 },
  { name: "Чебоксары", region: "Чувашия", district: "Приволжский", postalIndex: "428000", etaMinDays: 5, etaMaxDays: 6 },
  { name: "Киров", region: "Кировская обл.", district: "Приволжский", postalIndex: "610000", etaMinDays: 3, etaMaxDays: 4 },
  { name: "Йошкар-Ола", region: "Марий Эл", district: "Приволжский", postalIndex: "424000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Набережные Челны", region: "Татарстан", district: "Приволжский", postalIndex: "423800", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Нижнекамск", region: "Татарстан", district: "Приволжский", postalIndex: "423500", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Стерлитамак", region: "Башкортостан", district: "Приволжский", postalIndex: "453100", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Тольятти", region: "Самарская обл.", district: "Приволжский", postalIndex: "445000", etaMinDays: 5, etaMaxDays: 6 },
  { name: "Дзержинск", region: "Нижегородская обл.", district: "Приволжский", postalIndex: "606000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Саранск", region: "Мордовия", district: "Приволжский", postalIndex: "430000", etaMinDays: 5, etaMaxDays: 6 },
  { name: "Екатеринбург", region: "Свердловская обл.", district: "Уральский", postalIndex: "620000", etaMinDays: 2, etaMaxDays: 4 },
  { name: "Челябинск", region: "Челябинская обл.", district: "Уральский", postalIndex: "454000", etaMinDays: 3, etaMaxDays: 5 },
  { name: "Тюмень", region: "Тюменская обл.", district: "Уральский", postalIndex: "625000", etaMinDays: 3, etaMaxDays: 5 },
  { name: "Магнитогорск", region: "Челябинская обл.", district: "Уральский", postalIndex: "455000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Нижний Тагил", region: "Свердловская обл.", district: "Уральский", postalIndex: "622000", etaMinDays: 2, etaMaxDays: 4 },
  { name: "Курган", region: "Курганская обл.", district: "Уральский", postalIndex: "640000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Сургут", region: "ХМАО — Югра", district: "Уральский", postalIndex: "628400", etaMinDays: 2, etaMaxDays: 4 },
  { name: "Нижневартовск", region: "ХМАО — Югра", district: "Уральский", postalIndex: "628600", etaMinDays: 2, etaMaxDays: 4 },
  { name: "Ханты-Мансийск", region: "ХМАО — Югра", district: "Уральский", postalIndex: "628000", etaMinDays: 3, etaMaxDays: 5 },
  { name: "Новый Уренгой", region: "ЯНАО", district: "Уральский", postalIndex: "629300", etaMinDays: 2, etaMaxDays: 4 },
  { name: "Ноябрьск", region: "ЯНАО", district: "Уральский", postalIndex: "629800", etaMinDays: 2, etaMaxDays: 4 },
  { name: "Салехард", region: "ЯНАО", district: "Уральский", postalIndex: "629000", etaMinDays: 2, etaMaxDays: 3 },
  { name: "Златоуст", region: "Челябинская обл.", district: "Уральский", postalIndex: "456200", etaMinDays: 3, etaMaxDays: 5 },
  { name: "Миасс", region: "Челябинская обл.", district: "Уральский", postalIndex: "456300", etaMinDays: 3, etaMaxDays: 5 },
  { name: "Каменск-Уральский", region: "Свердловская обл.", district: "Уральский", postalIndex: "623400", etaMinDays: 2, etaMaxDays: 4 },
  { name: "Новосибирск", region: "Новосибирская обл.", district: "Сибирский", postalIndex: "630000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Омск", region: "Омская обл.", district: "Сибирский", postalIndex: "644000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Красноярск", region: "Красноярский край", district: "Сибирский", postalIndex: "660000", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Барнаул", region: "Алтайский край", district: "Сибирский", postalIndex: "656000", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Иркутск", region: "Иркутская обл.", district: "Сибирский", postalIndex: "664000", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Томск", region: "Томская обл.", district: "Сибирский", postalIndex: "634000", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Кемерово", region: "Кузбасс", district: "Сибирский", postalIndex: "650000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Новокузнецк", region: "Кузбасс", district: "Сибирский", postalIndex: "654000", etaMinDays: 5, etaMaxDays: 6 },
  { name: "Чита", region: "Забайкальский край", district: "Сибирский", postalIndex: "672000", etaMinDays: 7, etaMaxDays: 9 },
  { name: "Улан-Удэ", region: "Бурятия", district: "Сибирский", postalIndex: "670000", etaMinDays: 7, etaMaxDays: 9 },
  { name: "Горно-Алтайск", region: "Республика Алтай", district: "Сибирский", postalIndex: "649000", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Абакан", region: "Хакасия", district: "Сибирский", postalIndex: "655000", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Норильск", region: "Красноярский край", district: "Сибирский", postalIndex: "663300", etaMinDays: 5, etaMaxDays: 8 },
  { name: "Братск", region: "Иркутская обл.", district: "Сибирский", postalIndex: "665700", etaMinDays: 7, etaMaxDays: 9 },
  { name: "Ангарск", region: "Иркутская обл.", district: "Сибирский", postalIndex: "665800", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Владивосток", region: "Приморский край", district: "Дальневосточный", postalIndex: "690000", etaMinDays: 9, etaMaxDays: 12 },
  { name: "Хабаровск", region: "Хабаровский край", district: "Дальневосточный", postalIndex: "680000", etaMinDays: 8, etaMaxDays: 11 },
  { name: "Якутск", region: "Якутия", district: "Дальневосточный", postalIndex: "677000", etaMinDays: 8, etaMaxDays: 11 },
  { name: "Благовещенск", region: "Амурская обл.", district: "Дальневосточный", postalIndex: "675000", etaMinDays: 9, etaMaxDays: 12 },
  { name: "Чита-2", region: "Забайкальский край", district: "Дальневосточный", postalIndex: "672000", etaMinDays: 7, etaMaxDays: 9 },
  { name: "Южно-Сахалинск", region: "Сахалинская обл.", district: "Дальневосточный", postalIndex: "693000", etaMinDays: 10, etaMaxDays: 14 },
  { name: "Петропавловск-Камчатский", region: "Камчатский край", district: "Дальневосточный", postalIndex: "683000", etaMinDays: 10, etaMaxDays: 14 },
  { name: "Магадан", region: "Магаданская обл.", district: "Дальневосточный", postalIndex: "685000", etaMinDays: 10, etaMaxDays: 13 },
  { name: "Биробиджан", region: "ЕАО", district: "Дальневосточный", postalIndex: "679000", etaMinDays: 9, etaMaxDays: 12 },
  { name: "Комсомольск-на-Амуре", region: "Хабаровский край", district: "Дальневосточный", postalIndex: "681000", etaMinDays: 8, etaMaxDays: 11 },
  { name: "Находка", region: "Приморский край", district: "Дальневосточный", postalIndex: "692900", etaMinDays: 9, etaMaxDays: 12 },
  { name: "Уссурийск", region: "Приморский край", district: "Дальневосточный", postalIndex: "692500", etaMinDays: 9, etaMaxDays: 12 },
  { name: "Краснодар", region: "Краснодарский край", district: "Южный", postalIndex: "350000", etaMinDays: 5, etaMaxDays: 8 },
  { name: "Ростов-на-Дону", region: "Ростовская обл.", district: "Южный", postalIndex: "344000", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Волгоград", region: "Волгоградская обл.", district: "Южный", postalIndex: "400000", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Астрахань", region: "Астраханская обл.", district: "Южный", postalIndex: "414000", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Сочи", region: "Краснодарский край", district: "Южный", postalIndex: "354000", etaMinDays: 6, etaMaxDays: 9 },
  { name: "Новороссийск", region: "Краснодарский край", district: "Южный", postalIndex: "353900", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Таганрог", region: "Ростовская обл.", district: "Южный", postalIndex: "347900", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Симферополь", region: "Крым", district: "Южный", postalIndex: "295000", etaMinDays: 6, etaMaxDays: 9 },
  { name: "Севастополь", region: "Севастополь", district: "Южный", postalIndex: "299000", etaMinDays: 6, etaMaxDays: 9 },
  { name: "Ставрополь", region: "Ставропольский край", district: "Северо-Кавказский", postalIndex: "355000", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Махачкала", region: "Дагестан", district: "Северо-Кавказский", postalIndex: "367000", etaMinDays: 6, etaMaxDays: 9 },
  { name: "Грозный", region: "Чечня", district: "Северо-Кавказский", postalIndex: "364000", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Нальчик", region: "Кабардино-Балкария", district: "Северо-Кавказский", postalIndex: "360000", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Владикавказ", region: "Северная Осетия", district: "Северо-Кавказский", postalIndex: "362000", etaMinDays: 6, etaMaxDays: 9 },
  { name: "Майкоп", region: "Адыгея", district: "Северо-Кавказский", postalIndex: "385000", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Черкесск", region: "Карачаево-Черкессия", district: "Северо-Кавказский", postalIndex: "369000", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Пятигорск", region: "Ставропольский край", district: "Северо-Кавказский", postalIndex: "357500", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Кисловодск", region: "Ставропольский край", district: "Северо-Кавказский", postalIndex: "357700", etaMinDays: 6, etaMaxDays: 9 },
  { name: "Ярославль", region: "Ярославская обл.", district: "Центральный", postalIndex: "150000", etaMinDays: 4, etaMaxDays: 5 },
  { name: "Тверь", region: "Тверская обл.", district: "Центральный", postalIndex: "170000", etaMinDays: 4, etaMaxDays: 5 },
  { name: "Иваново", region: "Ивановская обл.", district: "Центральный", postalIndex: "153000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Владимир", region: "Владимирская обл.", district: "Центральный", postalIndex: "600000", etaMinDays: 4, etaMaxDays: 5 },
  { name: "Рязань", region: "Рязанская обл.", district: "Центральный", postalIndex: "390000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Тула", region: "Тульская обл.", district: "Центральный", postalIndex: "300000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Калуга", region: "Калужская обл.", district: "Центральный", postalIndex: "248000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Брянск", region: "Брянская обл.", district: "Центральный", postalIndex: "241000", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Орёл", region: "Орловская обл.", district: "Центральный", postalIndex: "302000", etaMinDays: 5, etaMaxDays: 6 },
  { name: "Курск", region: "Курская обл.", district: "Центральный", postalIndex: "305000", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Белгород", region: "Белгородская обл.", district: "Центральный", postalIndex: "308000", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Липецк", region: "Липецкая обл.", district: "Центральный", postalIndex: "398000", etaMinDays: 5, etaMaxDays: 6 },
  { name: "Тамбов", region: "Тамбовская обл.", district: "Центральный", postalIndex: "392000", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Воронеж", region: "Воронежская обл.", district: "Центральный", postalIndex: "394000", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Кострома", region: "Костромская обл.", district: "Центральный", postalIndex: "156000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Смоленск", region: "Смоленская обл.", district: "Центральный", postalIndex: "214000", etaMinDays: 5, etaMaxDays: 6 },
  { name: "Сергиев Посад", region: "Московская обл.", district: "Центральный", postalIndex: "141300", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Подольск", region: "Московская обл.", district: "Центральный", postalIndex: "142100", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Химки", region: "Московская обл.", district: "Центральный", postalIndex: "141400", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Мытищи", region: "Московская обл.", district: "Центральный", postalIndex: "141000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Люберцы", region: "Московская обл.", district: "Центральный", postalIndex: "140000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Королёв", region: "Московская обл.", district: "Центральный", postalIndex: "141070", etaMinDays: 4, etaMaxDays: 5 },
  { name: "Балашиха", region: "Московская обл.", district: "Центральный", postalIndex: "143900", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Одинцово", region: "Московская обл.", district: "Центральный", postalIndex: "143000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Красногорск", region: "Московская обл.", district: "Центральный", postalIndex: "143400", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Домодедово", region: "Московская обл.", district: "Центральный", postalIndex: "142030", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Щёлково", region: "Московская обл.", district: "Центральный", postalIndex: "141100", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Раменское", region: "Московская обл.", district: "Центральный", postalIndex: "140100", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Жуковский", region: "Московская обл.", district: "Центральный", postalIndex: "140180", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Серпухов", region: "Московская обл.", district: "Центральный", postalIndex: "142200", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Орехово-Зуево", region: "Московская обл.", district: "Центральный", postalIndex: "142600", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Коломна", region: "Московская обл.", district: "Центральный", postalIndex: "140400", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Электросталь", region: "Московская обл.", district: "Центральный", postalIndex: "144000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Обнинск", region: "Калужская обл.", district: "Центральный", postalIndex: "249030", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Ковров", region: "Владимирская обл.", district: "Центральный", postalIndex: "601900", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Муром", region: "Владимирская обл.", district: "Центральный", postalIndex: "602200", etaMinDays: 5, etaMaxDays: 6 },
  { name: "Зеленоград", region: "Москва", district: "Центральный", postalIndex: "124000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Ногинск", region: "Московская обл.", district: "Центральный", postalIndex: "142400", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Воскресенск", region: "Московская обл.", district: "Центральный", postalIndex: "140200", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Энгельс", region: "Саратовская обл.", district: "Приволжский", postalIndex: "413100", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Балаково", region: "Саратовская обл.", district: "Приволжский", postalIndex: "413840", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Волжский", region: "Волгоградская обл.", district: "Южный", postalIndex: "404100", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Шахты", region: "Ростовская обл.", district: "Южный", postalIndex: "346500", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Новочеркасск", region: "Ростовская обл.", district: "Южный", postalIndex: "346400", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Армавир", region: "Краснодарский край", district: "Южный", postalIndex: "352900", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Анапа", region: "Краснодарский край", district: "Южный", postalIndex: "353440", etaMinDays: 6, etaMaxDays: 9 },
  { name: "Геленджик", region: "Краснодарский край", district: "Южный", postalIndex: "353460", etaMinDays: 6, etaMaxDays: 9 },
  { name: "Ессентуки", region: "Ставропольский край", district: "Северо-Кавказский", postalIndex: "357600", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Минеральные Воды", region: "Ставропольский край", district: "Северо-Кавказский", postalIndex: "357200", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Дербент", region: "Дагестан", district: "Северо-Кавказский", postalIndex: "368600", etaMinDays: 7, etaMaxDays: 9 },
  { name: "Каспийск", region: "Дагестан", district: "Северо-Кавказский", postalIndex: "368230", etaMinDays: 6, etaMaxDays: 9 },
  { name: "Назрань", region: "Ингушетия", district: "Северо-Кавказский", postalIndex: "386100", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Кызыл", region: "Тыва", district: "Сибирский", postalIndex: "667000", etaMinDays: 7, etaMaxDays: 10 },
  { name: "Бийск", region: "Алтайский край", district: "Сибирский", postalIndex: "659300", etaMinDays: 5, etaMaxDays: 8 },
  { name: "Рубцовск", region: "Алтайский край", district: "Сибирский", postalIndex: "658200", etaMinDays: 6, etaMaxDays: 8 },
  { name: "Бердск", region: "Новосибирская обл.", district: "Сибирский", postalIndex: "633000", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Искитим", region: "Новосибирская обл.", district: "Сибирский", postalIndex: "633200", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Железногорск", region: "Красноярский край", district: "Сибирский", postalIndex: "662970", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Ачинск", region: "Красноярский край", district: "Сибирский", postalIndex: "662150", etaMinDays: 5, etaMaxDays: 7 },
  { name: "Усть-Илимск", region: "Иркутская обл.", district: "Сибирский", postalIndex: "666670", etaMinDays: 7, etaMaxDays: 9 },
  { name: "Тайшет", region: "Иркутская обл.", district: "Сибирский", postalIndex: "665000", etaMinDays: 6, etaMaxDays: 9 },
  { name: "Дубна", region: "Московская обл.", district: "Центральный", postalIndex: "141980", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Дмитров", region: "Московская обл.", district: "Центральный", postalIndex: "141800", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Пушкино", region: "Московская обл.", district: "Центральный", postalIndex: "141200", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Реутов", region: "Московская обл.", district: "Центральный", postalIndex: "143960", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Долгопрудный", region: "Московская обл.", district: "Центральный", postalIndex: "141700", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Видное", region: "Московская обл.", district: "Центральный", postalIndex: "142700", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Фрязино", region: "Московская обл.", district: "Центральный", postalIndex: "141190", etaMinDays: 4, etaMaxDays: 6 },
  { name: "Лобня", region: "Московская обл.", district: "Центральный", postalIndex: "141730", etaMinDays: 4, etaMaxDays: 6 },
];

export const TOP_CITY_NAMES = [
  "Воркута", "Сыктывкар", "Москва", "Санкт-Петербург", "Мурманск", "Архангельск",
  "Казань", "Екатеринбург", "Новосибирск", "Красноярск", "Краснодар", "Сочи"
];

export function findCity(name: string): CityInfo | undefined {
  const q = name.trim().toLowerCase();
  if (!q) return undefined;
  return CITIES.find((c) => c.name.toLowerCase() === q);
}

export function suggestCities(query: string, limit = 8): CityInfo[] {
  const q = query.trim().toLowerCase();
  if (!q) return CITIES.filter((c) => TOP_CITY_NAMES.includes(c.name)).slice(0, limit);
  const starts = CITIES.filter((c) => c.name.toLowerCase().startsWith(q));
  const contains = CITIES.filter((c) => !c.name.toLowerCase().startsWith(q) && c.name.toLowerCase().includes(q));
  return [...starts, ...contains].slice(0, limit);
}

const COMMON_STREETS = [
  "ул. Ленина", "ул. Мира", "ул. Гагарина", "ул. Пушкина", "ул. Победы", "ул. Центральная",
  "ул. Советская", "ул. Московская", "ул. Октябрьская", "ул. Северная", "ул. Южная",
  "ул. Чехова", "ул. Толстого", "ул. Горького", "ул. Энергетиков", "пр. Мира", "наб. Речная"
];

const CITY_STREETS: Record<string, string[]> = {
  "воркута": ["ул. Оленьсовхозная", "ул. Ленина", "Центральная площадь", "ул. Тиманская", "ул. Яновского", "ул. Московская", "ул. Шахтёрская"],
  "москва": ["ул. Тверская", "ул. Арбат", "ул. Ленина", "Ленинский проспект", "ул. Мира", "ул. Садовая", "Кутузовский проспект"],
  "санкт-петербург": ["Невский проспект", "ул. Ленина", "Лиговский проспект", "ул. Рубинштейна", "Каменноостровский проспект"],
  "сыктывкар": ["ул. Ленина", "ул. Советская", "ул. Первомайская", "Октябрьский проспект", "ул. Морозова"]
};

export function suggestStreets(cityName: string, query: string, limit = 6): string[] {
  const q = query.trim().toLowerCase();
  const own = CITY_STREETS[cityName.trim().toLowerCase()] ?? [];
  const all = [...own, ...COMMON_STREETS.filter((s) => !own.includes(s))];
  if (!q) return all.slice(0, limit);
  const hit = all.filter((s) => s.toLowerCase().includes(q));
  return (hit.length ? hit : all).slice(0, limit);
}
