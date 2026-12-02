import { X } from "lucide-react";

interface RulesModalProps {
  onClose: () => void;
}

export function RulesModal({ onClose }: RulesModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-4 backdrop-blur-xs">
      <div className="relative max-h-[85vh] w-full max-w-xl overflow-y-auto border-2 border-foreground bg-background p-6 shadow-[8px_8px_0_var(--crimson)] sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer les règles"
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>

        <p className="text-[11px] font-bold tracking-[0.2em] text-primary">LE MAGNAT / TYCOON</p>
        <h2 className="font-display mt-1 text-3xl italic text-foreground">RÈGLES COMPLÈTES DU JEU</h2>

        <div className="mt-5 space-y-4 text-sm leading-relaxed text-muted-foreground">
          <div>
            <h3 className="font-bold text-foreground">1. Objectif & Hiérarchie</h3>
            <p>
              Se débarrasser de toutes ses cartes avant les autres joueurs sur 3 manches. Ordre normal du plus faible au
              plus fort : <strong className="text-foreground">3 – 4 – 5 – 6 – 7 – 8 – 9 – 10 – V – D – R – A – 2 – Joker</strong>.
            </p>
          </div>
          <div>
            <h3 className="font-bold text-foreground">2. Combinaisons</h3>
            <p>
              Carte simple, Paire, Brelan ou Carré. Pour répondre, posez le même nombre de cartes d’une valeur supérieure,
              ou passez. Le Joker remplace n’importe quelle carte dans une combinaison.
            </p>
          </div>
          <div>
            <h3 className="font-bold text-foreground">3. Règles spéciales</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li><strong className="text-foreground">Stop du 8 :</strong> un 8 balaie immédiatement la table et vous rejouez.</li>
              <li><strong className="text-foreground">Joker & 3 de pique :</strong> un Joker seul balaie la table, sauf si le 3♠ le bat. Deux Jokers forment la paire invincible.</li>
              <li><strong className="text-foreground">Révolution :</strong> un carré inverse la hiérarchie jusqu’à la fin de la manche (un 2e carré la rétablit).</li>
              <li><strong className="text-foreground">Échanges :</strong> le dernier donne ses 2 meilleures cartes au Magnat, qui choisit 2 cartes à lui rendre. Le 3e donne sa meilleure carte au 2e, qui choisit 1 carte à lui rendre.</li>
              <li><strong className="text-foreground">Chute du Magnat :</strong> si le Magnat ne termine pas 1er à la manche suivante (2e, 3e ou dernier), il ne marque aucun point sur cette manche ; ses points des manches précédentes restent acquis.</li>
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-foreground">4. Points par manche</h3>
            <p>
              Seul le 1er de la manche marque des points, multipliés par le numéro de la manche : 3 joueurs 20, 4 joueurs 30, 5 joueurs 40, 6 joueurs 50 (ex. à 4 joueurs : 30 en manche 1, 60 en manche 2). Les autres marquent 0. Le total de la partie est la somme de toutes les manches.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}