const quiz = document.querySelector(".quiz");
const quizStyle = getComputedStyle(quiz);
const sceneWidth = parseFloat(quizStyle.getPropertyValue("--scene-width"));
const sceneHeight = parseFloat(quizStyle.getPropertyValue("--scene-height"));
const resultScene = document.getElementById("result-scene");
let selectedDestination;

function fitSceneToViewport() {
  const { clientWidth, clientHeight } = document.documentElement;
  const scale = Math.min(1, clientWidth / sceneWidth, clientHeight / sceneHeight);

  quiz.style.setProperty("--scene-scale", scale);
}

fitSceneToViewport();
window.addEventListener("resize", fitSceneToViewport);

function showScene(currentScene, nextSceneId) {
  const nextScene = document.getElementById(nextSceneId);
  if (nextScene === resultScene) renderResult();

  currentScene.hidden = true;
  nextScene.hidden = false;
  document.getElementById(nextScene.getAttribute("aria-labelledby")).focus({ preventScroll: true });
}

quiz.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-open-scene]");
  if (!trigger) return;

  showScene(trigger.closest(".quiz-scene"), trigger.getAttribute("aria-controls"));
});

let pendingSceneChange;

quiz.addEventListener("change", (event) => {
  const answer = event.target.closest(".answer-option input[type=radio]");
  if (!answer) return;

  const scene = answer.closest(".quiz-scene[data-next-scene]");
  if (!scene || scene.hidden) return;

  window.clearTimeout(pendingSceneChange);
  pendingSceneChange = window.setTimeout(() => showScene(scene, scene.dataset.nextScene), 200);
});

for (const carousel of quiz.querySelectorAll(".carousel")) {
  const slides = Array.from(carousel.querySelectorAll(".carousel__slide"));
  const status = carousel.querySelector('[role="status"]');
  const selectButton = carousel.querySelector(".carousel__select");
  let current = slides.findIndex((slide) => !slide.hidden);

  selectButton.addEventListener("click", () => {
    selectedDestination = slides[current];
  });

  carousel.addEventListener("click", (event) => {
    const arrow = event.target.closest("button[data-step]");
    if (!arrow) return;

    slides[current].hidden = true;
    current = (current + Number(arrow.dataset.step) + slides.length) % slides.length;
    slides[current].hidden = false;
    const city = slides[current].alt;
    status.textContent = `${city}, ${current + 1} dari ${slides.length}`;
  });
}

const instagramDialog = document.getElementById("instagram-share");
const instagramHint = instagramDialog.querySelector('[role="status"]');
const instagramManual = instagramDialog.querySelector(".instagram-manual");
const instagramDownload = instagramDialog.querySelector(".instagram-download");
let instagramFile;
let shareMessage = "";

function renderResult() {
  const city = selectedDestination.alt;
  const isYogyakarta = city === "Yogyakarta";
  const companion = quiz.querySelector('input[name="travel-companion"]:checked').value;
  const messages = {
    keluarga: `Luangkan waktu dan ajak keluargamu liburan ke ${city}!`,
    bestie: `Ajak bestie-mu liburan bareng ke ${city}!`,
    solo: `Luangkan waktu untuk me time dan liburan ke ${city}!`,
  };
  const title = messages[companion];
  document.getElementById("result-title").textContent = title;
  document.getElementById("result-articles-title").textContent = `Cari tahu tentang ${city} lebih lanjut`;

  const destinationImage = resultScene.querySelector(".result-header__destination");
  destinationImage.src = `assets/img/result-${city.toLowerCase()}.png`;
  resultScene.querySelector(".result-recommendations").hidden = !isYogyakarta;
  resultScene.querySelector(".result-articles__list").hidden = !isYogyakarta;
  resultScene.querySelector(".result-articles__more").href =
    `https://search.kompas.com/search/?q=${encodeURIComponent(`Wisata ${city}`)}`;

  const pageUrl = location.protocol === "file:" ? "" : location.href;
  shareMessage = pageUrl ? `${title} ${pageUrl}` : title;
  resultScene.querySelector('[data-share="whatsapp"]').href =
    `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
  resultScene.querySelector('[data-share="x"]').href =
    `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMessage)}`;
  const facebook = resultScene.querySelector('[data-share="facebook"]');
  if (pageUrl) {
    facebook.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`;
  }
  instagramFile = undefined;
  instagramDownload.href = destinationImage.src;
  instagramDownload.download = `liburan-${city.toLowerCase()}.png`;
  if (navigator.canShare && location.protocol !== "file:") {
    fetch(destinationImage.src).then(async response => {
      if (response.ok && instagramDownload.href === response.url) {
        instagramFile = new File([await response.blob()], instagramDownload.download, { type: "image/png" });
      }
    }).catch(() => { /* The original image remains available for download. */ });
  }
}

resultScene.querySelector(".result-share__instagram").addEventListener("click", () => {
  instagramHint.textContent = "Pilih tujuan berbagi.";
  instagramManual.hidden = true;
  instagramDialog.showModal();
});

instagramDialog.querySelector(".instagram-options").addEventListener("click", async event => {
  const mode = event.target.closest("[data-instagram]")?.dataset.instagram;
  if (!mode) return;
  const isDM = mode === "DM";
  const message = instagramManual.querySelector("textarea");
  message.hidden = !isDM;
  message.value = shareMessage;
  instagramDownload.hidden = isDM;
  instagramManual.querySelector(".instagram-open").href = isDM
    ? "https://www.instagram.com/direct/inbox/" : "https://www.instagram.com/";
  instagramManual.hidden = false;
  instagramHint.textContent = isDM
    ? "Salin pesan lalu tempel di percakapan Instagram."
    : `Unduh gambar lalu pilih dari galeri saat membuat ${mode}.`;
  const payload = isDM ? { text: shareMessage } : instagramFile && { files: [instagramFile] };
  if (!payload || !navigator.share || !navigator.canShare?.(payload)) return;
  try {
    await navigator.share(payload);
    instagramDialog.close();
  } catch (error) {
    if (error.name === "AbortError") return;
    instagramHint.textContent += " Menu berbagi perangkat tidak tersedia.";
  }
});
