# Dar Banat

A gold door, and a green courtyard behind it.

Everything comes from the logo: a lobed arch, a minaret between two palms, an eight-petal rosette, foil gold on a green that is almost night. The name means house of the daughters.

## The idea: Le Seuil, the threshold

A riad shows the street a plain wall and one door; the garden is inside. The site walks through that door. It opens in the dark green courtyard, steps out into daylight on plaster, and comes back to the green to book. **The arch is the only frame, the rosette is the only ornament, gold is the only light.**

## Logo

| Lockup | Use | Smallest size |
| --- | --- | --- |
| primary | Signage, print, splash, social posts | 120px or 30mm wide |
| horizontal | Website header, email, documents | 44px or 12mm high |
| emblem | Avatar, stamp, seal, key fob | 72px or 18mm wide |
| icon | App icon, small print, header on a phone | 40px or 10mm wide |
| monogram | Favicon, embroidery, towels | 16px or 6mm wide |
| wordmark | Where the arch already appears in the picture | 120px or 25mm wide |
| rosette | Divider, pattern, wax seal, bullets | 12px |

- Clear space: the height of one letter of DAR BANAT on every side; a quarter of the width for the icon.
- `gold` (foil gradient) on green-950, green-900 or a dark photo. `gold-flat` for print, embroidery and small sizes. `green` on plaster or white. `ivory`, `white`, `black` for one-colour work.
- Never gold on plaster, never on a busy photo, never recoloured, outlined, stretched or given a shadow.
- The 3D foil image is the original artwork, kept for splash and social only. It is a 1254px raster, so it never goes to print or into the header.

## Colour

Two themes. **Daylight** is plaster ground with green text. **Courtyard** is green-950 ground with ivory text and gold action. A page alternates them in full-width fields.

- Proportion on a page: about 60% plaster, 30% green, 8% gold, 2% rose.
- Gold is light, so it needs darkness: `gold-400` for text on green, `gold-700` for text on plaster. `gold-500` is for the logo and lines.
- `rose` is the daughters' colour: one small moment a page, never an error.
- Every text pair in both themes measures at least 4.5:1, and control borders and focus rings 3:1 (lowest measured: 3.42:1).
- Print: the screen gold has no exact CMYK match. Ask the printer for a metallic foil or a metallic ink swatch against `gold-500`, and a proof of `green-950`.

## Type

- **Marcellus** for display: a flared Roman, close to the letters of the logo. One weight, sentence case, tight tracking, big. Never for running text.
- **Hanken Grotesk** for everything else: quiet, clear, good numerals.
- **Reem Kufi** is reserved for Arabic, should the site have it. Arabic has no negative tracking.
- Never set the name in Marcellus where the wordmark fits.
- Load both with `next/font/google`, which self-hosts them: Marcellus 400; Hanken Grotesk 400 and 600; `display: swap`.

## Layout

- 12 columns, 1240px of content, gutter 16px on phone and 32px on desktop. Photos may bleed to the screen edge.
- Hero: full-bleed photo, title in the lower left, booking bar across the seam below. Never a centred title with two buttons and three cards.
- Alternate the rhythm: pinned, free, full-bleed, free. Two neighbouring sections never share a layout.
- Photos have square corners, or the arch. Nothing in between.

## Motion: two signatures, no third

1. **The door.** On the home page the hero photo starts inside the arch and opens to full bleed as you scroll (`clip-path`, pinned, under 150vh).
2. **The descent.** On the riad page one pinned section goes terrace, rooms, courtyard: three photos stacked, each sliding under the next.

Everything else is a 600ms fade and rise of 24px, once. Ease `cubic-bezier(.22,.8,.24,1)`. Animate transform, opacity and clip-path only. Off under `prefers-reduced-motion`; on phones the pins become plain sections. The main heading is never hidden behind a reveal.

## Pictures

- Real photographs of this house only. Light from one side, deep shadow, people from behind or hands only, water, brass, plaster, zellige.
- No HDR, no orange filter, no stock couples.
- WebP, 1920px at most, WebP only in `next/image`; one `priority` image a page; `sizes` on every image.
- All files live in R2, resolved by `mediaUrl(key)`: `brand/logo/…`, `rooms/<slug>/01.webp`. Only favicons and the web manifest stay in `public/`. SVG logos use `unoptimized`.

## Icons

Lucide, 1.5px stroke, 20px, in the colour of the text beside it. Amenities and functions only: never as decoration and never in a circle. The rosette is the only ornament.

## Voice

Speak as the house would: short, warm, exact. Say what the guest will see, hear or eat.

- Yes: "Breakfast is on the terrace. The call to prayer comes first."
- No: "An unforgettable luxury experience in an authentic oasis."
- Buttons say the action: "Book your stay", "See the rooms", "Check dates".
- Prices show the currency and what is included.

## Admin

The admin uses the same tokens, Daylight only, body font only, no motion and no arches.
