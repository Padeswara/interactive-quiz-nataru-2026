import { mkdir, readdir, writeFile } from "node:fs/promises";

// Supply the public landing page URL when generating pages for deployment.
const siteDirectory = new URL("../", import.meta.url);
const imageDirectory = "assets/img/share-img/";
const shareDirectory = new URL("share/", siteDirectory);
const publicAddress = process.argv[2];
const publicBase = publicAddress ? new URL(publicAddress) : null;
if (publicBase) {
  if (!["https:", "http:"].includes(publicBase.protocol) || publicBase.search || publicBase.hash) {
    throw new Error("Gunakan URL publik landing page tanpa query atau hash.");
  }
  publicBase.pathname = publicBase.pathname.replace(/\/(?:index\.html)?$/, "") + "/";
}

const description = "Yuk ikutan spill hasil liburanmu juga!";
const companionTitles = {
  keluarga: city => `Luangkan waktu dan ajak keluargamu liburan ke ${city}!`,
  bestie: city => `Ubah wacana di grup chat jadi trip bareng bestie ke ${city}!`,
  solotrip: city => `Habiskan jatah cutimu untuk self-reward ke ${city}!`,
};

function escapeHtml(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function renderPage({ title, image, canonical }) {
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} | One Two Trip!</title>
  <meta name="description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="id_ID">
  <meta property="og:site_name" content="One Two Trip! | Kompas.com">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  ${canonical ? `<meta property="og:url" content="${canonical}">\n  ` : ""}<meta property="og:image" content="${image}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="600">
  <meta property="og:image:height" content="300">
  <meta property="og:image:alt" content="${title}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${title}">
</head>
<body>
  <main>
    <h1>${title}</h1>
    <p><a href="../index.html" id="quiz-link">Ikuti kuis One Two Trip!</a></p>
  </main>
  <script>location.replace(document.getElementById("quiz-link").href);</script>
</body>
</html>
`;
}

const images = await readdir(new URL(imageDirectory, siteDirectory));
await mkdir(shareDirectory, { recursive: true });

for (const filename of images) {
  const match = /^([a-z]+)-(keluarga|bestie|solotrip)\.jpg$/.exec(filename);
  if (!match) continue;

  const [, citySlug, companion] = match;
  const shareName = `${citySlug}-${companion}`;
  if (!images.includes(`${shareName}-story.jpg`)) {
    throw new Error(`Gambar Story belum tersedia untuk ${shareName}.`);
  }

  const city = citySlug[0].toUpperCase() + citySlug.slice(1);
  const pageName = `${shareName}.html`;
  const imagePath = imageDirectory + filename;
  const image = publicBase ? new URL(imagePath, publicBase).href : `../${imagePath}`;
  const canonical = publicBase ? escapeHtml(new URL(`share/${pageName}`, publicBase).href) : "";
  const title = escapeHtml(companionTitles[companion](city));
  await writeFile(new URL(pageName, shareDirectory), renderPage({ title, image: escapeHtml(image), canonical }));
}
