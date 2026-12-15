const sharePartners = { KEL: "keluarga", TEM: "bestie", SOL: "solotrip" };

function getShareDetails(city, partner, pageUrl) {
  const titles = {
    keluarga: `Luangkan waktu dan ajak keluargamu liburan ke ${city}!`,
    bestie: `Ubah wacana di grup chat jadi trip bareng bestie ke ${city}!`,
    solotrip: `Habiskan jatah cutimu untuk self-reward ke ${city}!`,
  };
  const url = new URL(pageUrl);
  url.search = "";
  url.hash = "";
  return {
    title: titles[partner],
    description: "Aku sudah menemukan rencana liburanku. Sekarang giliran kamu, yuk cobain juga!",
    filename: `${city.toLowerCase()}-${partner}.jpg`,
    url: url.protocol === "file:" ? "" : url.href,
  };
}
