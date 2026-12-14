# Промпт для генерации логотипа «Оленевод» (Olenevod)

Готовые промпты для нейросетей (DALL-E / Midjourney / Ideogram / Kandinsky и др.).
Основной вариант — английский (генераторы понимают его точнее), ниже русский дубль,
два запасных стилевых направления и негативный промпт. Текущий векторный знак
проекта лежит в `apps/web/public/logo.svg` — его можно прикрепить как референс
(референс: только композиция и характер знака).

## Основной промпт (EN, копировать целиком)

```
Create a premium minimalist logo for "ОЛЕНЕВОД" (OLENEVOD), a reindeer-herding
agricultural production cooperative and venison store from Vorkuta in the
Russian Arctic. The cooperative herds reindeer in the tundra, produces venison
(steaks, fillets, ground meat, sausages, jerky and delicacies) and ships it
frozen across Russia in cold-chain thermoboxes at -18°C. Customers are home
cooks, chefs and HoReCa buyers who value honest northern craftsmanship,
traceability from herd to plate, and calm reliability — not a tech startup.

BRAND CHARACTER: calm northern premium. Arctic silence, tundra dawn,
handcrafted producer cooperative, quiet confidence, natural materials,
generations of indigenous reindeer herding. Timeless, restrained, expensive
feeling without luxury clichés.

DESIGN (emblem only, no text inside the emblem):
- A flat vector emblem built from elegant symmetric reindeer antlers forming
  a crown-like arch, above a minimal geometric reindeer head silhouette.
- Clean confident lines, balanced negative space, generous safe margins,
  centered composition.
- One tiny deep-red diamond accent on the forehead — the single accent
  element, brand color #9B2D3A (deep burgundy).
- Palette strictly: near-black #0B0B0C and warm off-white #FBFBF9, plus the
  single burgundy accent #9B2D3A. No other colors.
- The mark must work perfectly in a single-color version, legible as a
  16x16 favicon and as large retail signage, flat and scalable in any size.

TEXT (only if you can render Cyrillic flawlessly):
- Wordmark «ОЛЕНЕВОД» in uppercase, elegant humanist sans-serif, wide letter
  spacing, placed below or right of the emblem. Spell it exactly like that.
- Small tagline under the wordmark: «оленина из Воркуты» in regular case.
- IMPORTANT: if Cyrillic letters risk being distorted, output the emblem
  WITHOUT any text at all. A clean mark with no text is better than wrong
  letters.

OUTPUT: two versions — primary on near-black #0B0B0C background (off-white
mark), and reversed on warm off-white #FBFBF9 background (near-black mark).
Flat vector logo presentation, no mockup scene, no packaging photo.
```

## Негативный промпт (добавлять всегда)

```
no photography, no photorealism, no 3d render, no mockup, no packaging shot,
no gradient, no neon glow, no purple, no blue, no glassmorphism, no bevels,
no drop shadows, no cartoon, no cute mascot, no deer face looking at camera
with big eyes, no hunting trophy, no rifle, no blood, no raw meat photo,
no steak photo, no people, no stock-vector-pack look, no clip-art, no
gibberish letters, no distorted Cyrillic text, no watermark, no random small
text, no stars-and-stripes heraldry, no gold luxury clichés
```

## Русский вариант (для Kandinsky / Шедеврум и др.)

```
Премиальный минималистичный логотип для «ОЛЕНЕВОД» — сельскохозяйственного
кооператива оленеводов из Воркуты (Арктика), который производит оленину
(стейки, вырезку, фарш, колбасы, деликатесы) и доставляет её замороженной по
всей России в термобоксах при −18 °C. Характер бренда: спокойный северный
премиум, честность ремесла, тишина тундры, надёжность кооператива потомственных
оленеводов — без стартаперской суеты и люксовых клише. Дизайн: плоская
векторная эмблема из изящных симметричных оленьих рогов аркой-корона над
минималистичным геометрическим силуэтом головы оленя, уверенные чистые линии,
воздух и негативное пространство, один маленький акцент — тёмно-красный ромб
на лбу (#9B2D3A). Цвета строго: почти чёрный #0B0B0C, тёплый светло-серый
#FBFBF9 и единственный акцент #9B2D3A. Без букв внутри эмблемы, без градиентов,
без фото, без 3D, без мультяшности и неона. Знак должен читаться в одну краску
и в размере фавиконки 16×16, и на большой вывеске. Если добавляете текст —
только точно «ОЛЕНЕВОД» заглавными, элегантным гротеском с широким трекингом;
если кириллица может исказиться — лучше эмблема совсем без текста. Две версии:
на тёмном фоне и на светлом.
```

## Запасное направление B — эмблема-печать кооператива

```
Circular badge / seal logo for the same cooperative: round emblem like a
producer's stamp, reindeer antlers crown in the center, a low tundra horizon
line with a small sun disc below the antlers, fine ring border, the words
«ПСК ОЛЕНЕВОД» curved along the top of the ring and «ВОРКУТА» along the
bottom (only if Cyrillic is rendered flawlessly, otherwise ring without
text). Flat vector, one color near-black on off-white, burgundy accent only
on the sun disc. Timeless cooperative-trust feel, no gradients, no photo.
```

## Запасное направление C — монограмма «О»

```
Minimal monogram logo: the letter «О» (Cyrillic O) drawn as a perfect ring,
with symmetric reindeer antlers growing from the top of the ring like a
crown, one small burgundy diamond inside the ring center. Flat vector,
near-black #0B0B0C on warm off-white #FBFBF9, single burgundy accent
#9B2D3A, ultra clean, premium, lots of negative space, works at favicon size.
```

## После генерации (важно)

1. Проверьте кириллицу по буквам: О-Л-Е-Н-Е-В-О-Д. Любая деформация — знак без текста лучше.
2. Векторизуйте выбранный вариант (Vectorizer.ai / Inkscape / Illustrator) и сохраните SVG — растровый JPG логотипом не является.
3. Проверьте знак в размере 16×16, 32×32 и на тёмном/светлом фоне.
4. Файлы кладутся в `apps/web/public/` (замена `favicon.svg`, `logo.svg`, `icon-*.png`, `og.jpg` пересобирается `node scripts/generate-brand.mjs`), знак в коде — `apps/web/components/Brandmark.tsx`.
