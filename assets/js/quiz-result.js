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
