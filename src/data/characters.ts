import jokerAsset from "@/assets/characters/joker.png.asset.json";
import annAsset from "@/assets/characters/ann.png.asset.json";
import goroAsset from "@/assets/characters/goro.png.asset.json";
import ryujiAsset from "@/assets/characters/ryuji.png.asset.json";
import morganaAsset from "@/assets/characters/morgana.png.asset.json";
import yusukeAsset from "@/assets/characters/yusuke.png.asset.json";
import makotoAsset from "@/assets/characters/makoto.png.asset.json";
import futabaAsset from "@/assets/characters/futaba.png.asset.json";
import haruAsset from "@/assets/characters/haru.png.asset.json";
import kasumiAsset from "@/assets/characters/kasumi.png.asset.json";

export interface Character {
  id: string;
  number: string;
  name: string;
  fullName: string;
  codeName: string;
  title: string;
  quote: string;
  traits: string;
  bio: string;
  victoryLine: string;
  portrait: string;
  panelBg: string;
}

export const CHARACTERS: Character[] = [
  {
    id: "joker",
    number: "01",
    name: "JOKER",
    fullName: "Ren Amamiya",
    codeName: "Joker",
    title: "Le chef des Voleurs Fantômes",
    quote: "« Je vole les cœurs, pas les cartes. »",
    traits: "Calme · Audacieux · Insaisissable",
    bio: "Envoyé à Tokyo sous le poids d’une fausse accusation, Ren mène les Voleurs Fantômes avec un sang-froid que rien ne trouble.",
    victoryLine: "La partie est terminée. À la prochaine !",
    portrait: jokerAsset.url,
    panelBg: "var(--crimson)",
  },
  {
    id: "ann",
    number: "02",
    name: "ANN",
    fullName: "Ann Takamaki",
    codeName: "Panther",
    title: "La Panthère écarlate",
    quote: "« Un sourire, un coup d’éclat, et la table est à moi. »",
    traits: "Flamboyante · Loyale · Impulsive",
    bio: "Mannequin au cœur ardent, Ann refuse l’injustice et joue avec une fougue qui renverse les parties les plus serrées.",
    victoryLine: "Haha ! Personne ne résiste à la Panthère !",
    portrait: annAsset.url,
    panelBg: "oklch(0.76 0.16 350)",
  },
  {
    id: "goro",
    number: "03",
    name: "GORO",
    fullName: "Goro Akechi",
    codeName: "Crow",
    title: "Le détective prodige",
    quote: "« Chaque carte posée trahit votre prochaine erreur. »",
    traits: "Calculateur · Charismatique · Impitoyable",
    bio: "Jeune détective adulé par les médias, Goro lit ses adversaires comme un livre ouvert et ne laisse rien au hasard.",
    victoryLine: "Échec et mat. C’était prévisible dès le premier tour.",
    portrait: goroAsset.url,
    panelBg: "oklch(0.78 0.05 90)",
  },
  {
    id: "ryuji",
    number: "04",
    name: "RYUJI",
    fullName: "Ryuji Sakamoto",
    codeName: "Skull",
    title: "L’éclair rebelle",
    quote: "« On fonce dans le tas et on rafle la couronne ! »",
    traits: "Franc · Intrépide · Explosif",
    bio: "Ancien coureur au tempérament de feu, Ryuji joue sans retenue et adore déclencher une Révolution au moment critique.",
    victoryLine: "Ouais ! Pour de vrai, j’ai gagné !",
    portrait: ryujiAsset.url,
    panelBg: "var(--electric-yellow)",
  },
  {
    id: "morgana",
    number: "05",
    name: "MORGANA",
    fullName: "Morgana",
    codeName: "Mona",
    title: "Le guide du Métavers",
    quote: "« Ne m’appelez pas chat — appelez-moi le Magnat ! »",
    traits: "Rusé · Fier · Vif",
    bio: "Mentor des Voleurs Fantômes, Morgana maîtrise les ficelles du jeu et guette toujours le bon 8 pour balayer la table.",
    victoryLine: "Tu vois ? C’est ça, la classe d’un vrai maître !",
    portrait: morganaAsset.url,
    panelBg: "oklch(0.50 0.02 260)",
  },
  {
    id: "yusuke",
    number: "06",
    name: "YUSUKE",
    fullName: "Yusuke Kitagawa",
    codeName: "Fox",
    title: "L’esthète solitaire",
    quote: "« Quelle composition sublime… ce carré est une œuvre d’art. »",
    traits: "Excentrique · Inspiré · Précis",
    bio: "Peintre prodige obsédé par la beauté pure, Yusuke traite chaque manche comme une toile où chaque combinaison compte.",
    victoryLine: "Magnifique… une victoire d’une harmonie parfaite.",
    portrait: yusukeAsset.url,
    panelBg: "oklch(0.62 0.14 205)",
  },
  {
    id: "makoto",
    number: "07",
    name: "MAKOTO",
    fullName: "Makoto Niijima",
    codeName: "Queen",
    title: "La stratège implacable",
    quote: "« J’ai déjà calculé vos trois prochains tours. »",
    traits: "Méthodique · Déterminée · Juste",
    bio: "Présidente du conseil des élèves devenue stratège des Voleurs Fantômes, Makoto contrôle le rythme de la table avec rigueur.",
    victoryLine: "La discipline paie toujours. Belle partie.",
    portrait: makotoAsset.url,
    panelBg: "var(--royal-blue)",
  },
  {
    id: "futaba",
    number: "08",
    name: "FUTABA",
    fullName: "Futaba Sakura",
    codeName: "Oracle",
    title: "L’Oracle insaisissable",
    quote: "« Probabilité de votre défaite : 99,8 %. »",
    traits: "Géniale · Malicieuse · Rapide",
    bio: "Hackeuse de génie capable de compter toutes les cartes en un clin d’œil, Futaba adore surprendre avec un 3 de pique.",
    victoryLine: "GG EZ ! Mon algorithme ne se trompe jamais !",
    portrait: futabaAsset.url,
    panelBg: "var(--emerald-teal)",
  },
  {
    id: "haru",
    number: "09",
    name: "HARU",
    fullName: "Haru Okumura",
    codeName: "Noir",
    title: "La dame de velours",
    quote: "« Excusez-moi… mais je vais devoir prendre cette manche. »",
    traits: "Élégante · Douce · Redoutable",
    bio: "Héritière raffinée au sourire désarmant, Haru cache sous sa politesse exquise un sens tactique redoutable.",
    victoryLine: "Oh, quelle agréable victoire ! Un peu de thé ?",
    portrait: haruAsset.url,
    panelBg: "oklch(0.62 0.11 295)",
  },
  {
    id: "kasumi",
    number: "10",
    name: "KASUMI",
    fullName: "Kasumi Yoshizawa",
    codeName: "Violet",
    title: "La grâce écarlate",
    quote: "« Un enchaînement parfait, du début jusqu’au final ! »",
    traits: "Gracieuse · Persévérante · Agile",
    bio: "Gymnaste d’exception à la volonté de fer, Kasumi enchaîne ses cartes avec une fluidité qui laisse la table sans voix.",
    victoryLine: "Merci pour cette partie ! J’ai tout donné !",
    portrait: kasumiAsset.url,
    panelBg: "oklch(0.52 0.22 18)",
  },
];
/** The 11th, player-made character: any picture and nickname. */
export const CUSTOM_ID = "perso";

export interface CustomLook {
  name: string;
  portrait: string;
}

const PLACEHOLDER_PORTRAIT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 180"><rect width="160" height="180" fill="#111"/><circle cx="80" cy="62" r="22" fill="#d7263d"/><path d="M44 150c4-38 20-56 36-56s32 18 36 56z" fill="#d7263d"/><text x="80" y="172" font-size="14" font-family="sans-serif" font-weight="bold" fill="#fff" text-anchor="middle">?</text></svg>',
  );

export function makeCustomCharacter(look?: Partial<CustomLook> | null): Character {
  const name = look?.name?.trim().slice(0, 16).toUpperCase() || "PERSO";
  return {
    id: CUSTOM_ID,
    number: "11",
    name,
    fullName: name,
    codeName: name,
    title: "Votre propre Voleur Fantôme",
    quote: "« Mon visage, mes règles. »",
    traits: "Unique · Personnalisé · Imprévisible",
    bio: "Choisissez n’importe quelle image et un pseudo pour entrer au club sous vos propres couleurs.",
    victoryLine: "C’était ma partie !",
    portrait: look?.portrait || PLACEHOLDER_PORTRAIT,
    panelBg: "var(--crimson)",
  };
}

export function characterFor(characterId: string, custom?: CustomLook | null): Character {
  if (characterId === CUSTOM_ID) return makeCustomCharacter(custom);
  return CHARACTERS.find((c) => c.id === characterId) ?? CHARACTERS[0]!;
}
