import type { Product } from "@/lib/shop";

const customerVideos = [
  "/videos/wallpaper-installations/customer-installation-01.mp4",
  "/videos/wallpaper-installations/customer-installation-02.mp4",
];

const customerReviews = [
  { file: "customer-review-striped", label: "Striped wallpaper" },
  { file: "customer-review-marble", label: "Marble wallpaper" },
];

export function hasWallpaperInstallations(product: Product) {
  const name = `${product.display_name || ""} ${product.id}`;
  return (
    !/glue|adhesive glue/i.test(name) &&
    (product.category === "Wall paper sheets" || /wall\s*paper/i.test(name))
  );
}

export function WallpaperInstallations() {
  return (
    <>
      <section className="dm-section" aria-labelledby="wallpaper-installation-charges">
        <h2 id="wallpaper-installation-charges" className="font-display text-xl font-semibold">
          Wallpaper installation charges
        </h2>
        <dl className="mt-4 grid max-w-[900px] gap-px border border-brand-line bg-brand-line sm:grid-cols-2">
          <div className="bg-brand-paper p-4">
            <dt>Standard installation</dt>
            <dd className="mt-1">
              <strong className="text-brand-primary">PKR 10 per sq ft</strong>
              <span className="mt-1 block text-sm text-brand-ink-soft">
                One 10 × 10 ft wall costs PKR 1,000 in labour.
              </span>
            </dd>
          </div>
          <div className="bg-brand-paper p-4">
            <dt>Installation for a 300 sq ft roll</dt>
            <dd className="mt-1 font-semibold text-brand-primary">PKR 2,500 fixed per roll</dd>
          </div>
        </dl>
        <ul className="mt-4 grid max-w-[900px] gap-2 text-sm leading-relaxed text-brand-ink-soft">
          <li>
            <strong>Within 5 km of Walton Road, Lahore.</strong> No extra fuel charge.
          </li>
          <li>
            <strong>More than 5 km from Walton Road, within Lahore.</strong> Fuel charges apply.
          </li>
          <li>
            <strong>Outside Lahore.</strong> Pay installation labour plus round-trip transport fare.
          </li>
        </ul>
      </section>
      <section className="dm-section" aria-labelledby="wallpaper-customer-reviews">
        <h2 id="wallpaper-customer-reviews" className="font-display text-xl font-semibold">
          Customer video reviews
        </h2>
        <p className="mt-3 text-sm text-brand-ink-soft">
          Wallpaper in our customers’ homes. Tap a video to watch with sound.
          Designs shown may differ from the selected product.
        </p>
        <div className="mx-auto my-6 grid max-w-[600px] gap-6 sm:grid-cols-2">
          {customerReviews.map(({ file, label }) => (
            <figure key={file} className="m-0">
              <video
                src={`/videos/wallpaper-installations/${file}.mp4`}
                poster={`/videos/wallpaper-installations/${file}.jpg`}
                aria-label={`${label} customer video review`}
                controls
                playsInline
                preload="none"
                className="mx-auto block aspect-[9/16] w-full max-w-[36.5svh] bg-brand-ink object-contain"
              >
                <a href={`/videos/wallpaper-installations/${file}.mp4`}>
                  Watch {label.toLowerCase()} customer review
                </a>
              </video>
              <figcaption className="mt-3 text-center text-sm font-medium">{label}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className="dm-section" aria-labelledby="wallpaper-customer-videos">
        <h2 id="wallpaper-customer-videos" className="font-display text-xl font-semibold">
          Customer installation videos
        </h2>
        <div className="mx-auto my-6 grid max-w-[600px] gap-6 sm:grid-cols-2">
          {customerVideos.map((src, index) => (
            <video
              key={src}
              src={src}
              aria-label={`Customer wallpaper installation ${index + 1}`}
              controls
              playsInline
              preload="metadata"
              className="mx-auto block aspect-[9/16] w-full max-w-[36.5svh] bg-brand-ink object-contain"
            >
              <a href={src}>Open installation video {index + 1}</a>
            </video>
          ))}
        </div>
      </section>
      <section className="dm-section" aria-labelledby="wallpaper-installations">
        <h2 id="wallpaper-installations">Our school installations · ہمارے لگائے ہوئے وال پیپر</h2>
        <p>
          Real project photos supplied by Dawood Mart, showing full-wall and half-wall
          installations. Designs shown may differ from the selected product. These are installation
          examples, not customer ratings.
        </p>
        <p lang="ur" dir="rtl">
          اسکول میں ہمارے کیے ہوئے کام کی اصل تصاویر۔ خریدنے سے پہلے اپنا ڈیزائن منتخب کریں۔ سیلن یا
          رساؤ پہلے درست کریں اور وال پیپر صاف، خشک دیوار پر لگائیں۔
        </p>
        <div style={{ display: "grid", gap: 24, maxWidth: 900, margin: "24px auto" }}>
          {Array.from({ length: 20 }, (_, index) => (
            <figure key={index} style={{ margin: 0 }}>
              <img
                src={`/images/wallpaper-installations/school-${String(index + 1).padStart(2, "0")}.jpeg`}
                alt={`Dawood Mart school wallpaper installation — view ${index + 1}`}
                loading="lazy"
                decoding="async"
                style={{ display: "block", width: "100%", height: "auto", borderRadius: 10 }}
              />
              <figcaption style={{ fontSize: 12, marginTop: 8 }}>
                School installation · {index + 1} / 20
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
