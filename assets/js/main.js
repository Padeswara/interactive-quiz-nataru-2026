const quiz = document.querySelector(".quiz");
const quizStyle = getComputedStyle(quiz);
const sceneWidth = parseFloat(quizStyle.getPropertyValue("--scene-width"));
const sceneHeight = parseFloat(quizStyle.getPropertyValue("--scene-height"));
const resultScene = document.getElementById("result-scene");
const backsound = document.getElementById("backsound");
const buttonClickSound = document.getElementById("button-click-sound");
backsound.volume = 0.3;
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

function playButtonClick() {
  buttonClickSound.currentTime = 0;
  buttonClickSound.play().catch(() => {});
}

quiz.addEventListener("click", (event) => {
  if (event.target.closest("button:not(:disabled)")) playButtonClick();

  const trigger = event.target.closest("[data-open-scene]");
  if (!trigger) return;

  if (trigger.hasAttribute("data-start-backsound")) backsound.play().catch(() => {});
  showScene(trigger.closest(".quiz-scene"), trigger.getAttribute("aria-controls"));
});

let pendingSceneChange;

quiz.addEventListener("change", (event) => {
  const answer = event.target.closest(".answer-option input[type=radio]");
  if (!answer) return;

  const scene = answer.closest(".quiz-scene[data-next-scene]");
  if (!scene || scene.hidden) return;
  playButtonClick();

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

const shareButtons = resultScene.querySelectorAll("[data-share]");
const shareCompanions = { KEL: "keluarga", TEM: "bestie", SOL: "solotrip" };

function appendPlacePhoto(container, place) {
  if (!place.image) return;
  const photo = document.createElement("img");
  photo.src = "assets/img/img-artikel/" + place.image;
  photo.alt = "";
  photo.width = photo.height = 100;
  photo.className = "result-recommendation__photo";
  container.append(photo);
}

function showRecommendations(places) {
  const recommendations = resultScene.querySelector(".result-recommendations");
  recommendations.replaceChildren();
  for (const place of places) {
    const card = document.createElement("div");
    card.className = "result-recommendation";
    const details = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = place.name;
    const description = document.createElement("p");
    description.textContent = place.description;
    details.append(name, description);
    if (place.mapsUrl) {
      const mapsLink = document.createElement("a");
      mapsLink.className = "result-recommendation__maps";
      mapsLink.href = place.mapsUrl;
      mapsLink.target = "_blank";
      mapsLink.rel = "noopener noreferrer";
      mapsLink.textContent = "Buka Google Maps";
      mapsLink.setAttribute("aria-label", `Buka Google Maps untuk ${place.name}`);
      details.append(mapsLink);
    }
    appendPlacePhoto(card, place);
    card.append(details);
    recommendations.append(card);
  }
}

const articleDateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta",
});

function showArticles(cityArticles) {
  const articles = resultScene.querySelector(".result-articles__list");
  articles.replaceChildren();
  for (const place of cityArticles) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.className = "result-article";
    const articleUrl = new URL(place.article, document.baseURI);
    articleUrl.searchParams.set("source", "onetwotrip");
    link.href = articleUrl.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    appendPlacePhoto(link, place);
    const body = document.createElement("div");
    body.className = "result-article__body";
    const label = document.createElement("h4");
    label.textContent = place.articleTitle;
    const source = document.createElement("p");
    source.textContent = place.articleChannel;
    const date = document.createElement("time");
    date.dateTime = place.publishedAt;
    date.textContent = articleDateFormat.format(new Date(place.publishedAt));
    body.append(label, source, date);
    link.append(body);
    item.append(link);
    articles.append(item);
  }
}

function getQuizResult({ city, cityCode, companion, preference, budget }) {
  const titles = {
    KEL: `Luangkan waktu dan ajak keluargamu liburan ke ${city}!`,
    TEM: `Ubah wacana di grup chat jadi trip bareng bestie ke ${city}!`,
    SOL: `Habiskan jatah cutimu untuk self-reward ke ${city}!`,
  };
  const key = [cityCode, companion, preference, budget].join("-");
  const places = (recommendationRanking[key] || []).map(id => destinations[id]);
  const cityArticles = Object.entries(destinations)
    .filter(([id, place]) => id.startsWith(cityCode + "-") && place.article)
    .map(([, place]) => place);
  return { title: titles[companion], places, cityArticles };
}

function renderResult() {
  const city = selectedDestination.alt;
  const answerCode = name => quiz.querySelector(`input[name="travel-${name}"]:checked`).dataset.code;
  const companion = answerCode("companion");
  const { title, places, cityArticles } = getQuizResult({
    city,
    cityCode: selectedDestination.dataset.code,
    companion,
    preference: answerCode("preference"),
    budget: answerCode("budget"),
  });
  document.getElementById("result-title").textContent = title;
  document.getElementById("result-articles-title").textContent = `Cari tahu tentang ${city} lebih lanjut`;

  const destinationImage = resultScene.querySelector(".result-header__destination");
  destinationImage.src = selectedDestination.dataset.resultImage || `assets/img/result-${city.toLowerCase()}.png`;
  showRecommendations(places);
  showArticles(cityArticles);
  configureSharing(city, companion);
}

function getShareCaption(city, companion) {
  // Copy sementara untuk hasil kuis.
  const copy = {
    KEL: {
      title: `Liburan ke ${city} bareng keluarga!`,
      description: `Aku mau ajak keluarga jalan-jalan ke ${city}. Kalau kamu, mau liburan ke mana?`,
    },
    TEM: {
      title: `Liburan ke ${city} bareng bestie!`,
      description: `Saatnya ajak bestie ke ${city} biar rencana di grup chat jadi kenyataan. Siapa yang mau ikut?`,
    },
    SOL: {
      title: `Solo trip ke ${city}!`,
      description: `Aku mau menjelajahi ${city} sesuka hati, dari pagi sampai malam. Kamu mau coba solo trip ke mana?`,
    },
  };
  const { title, description } = copy[companion];
  const landingUrl = new URL(location.href);
  landingUrl.search = "";
  landingUrl.hash = "";
  return [title, description, landingUrl.href].join("\n\n");
}

function configureSharing(city, companion) {
  const name = city.toLowerCase() + "-" + shareCompanions[companion];
  const caption = getShareCaption(city, companion);
  for (const button of shareButtons) {
    const isInstagram = button.dataset.share === "instagram";
    const suffix = isInstagram ? "-story.jpg" : ".jpg";
    prepareShareButton(button, name + suffix, isInstagram ? "" : caption);
  }
}

async function prepareShareButton(button, filename, caption) {
  const url = "assets/img/share-img/" + filename;
  button.dataset.filename = filename;
  button.disabled = true;
  let file;
  if (navigator.share && navigator.canShare && location.protocol !== "file:") {
    try {
      const response = await fetch(url);
      if (response.ok) {
        const candidate = new File([await response.blob()], filename, { type: "image/jpeg" });
        if (navigator.canShare({ files: [candidate] })) file = candidate;
      }
    } catch {
      // The image can still be downloaded.
    }
  }
  if (button.dataset.filename !== filename) return;
  button.onclick = async () => {
    if (file) {
      try {
        const payload = { files: [file] };
        if (caption && navigator.canShare({ ...payload, text: caption })) {
          payload.text = caption;
        }
        await navigator.share(payload);
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    const download = document.createElement("a");
    download.href = url;
    download.download = filename;
    download.click();
  };
  button.disabled = false;
}
