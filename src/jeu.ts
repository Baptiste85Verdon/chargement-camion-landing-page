// Logique du mini-jeu « Chargez ce camion en 30 secondes ».
//
// Le camion est vu de dessus : une grille de COLONNES cases (du fond vers les
// portes) sur RANGEES cases (de la paroi gauche à la paroi droite). Chaque
// article est un rectangle de cases, qu'on peut tourner d'un quart de tour.
// Les articles remplissent exactement le camion : un chargement parfait existe,
// et le solveur le trouve pour de vrai (pas de résultat écrit d'avance).

export const COLONNES = 10
export const RANGEES = 4

export interface Article {
  id: string
  nom: string
  /** Commande à laquelle appartient l'article : C1, C2 ou C3. */
  commande: 1 | 2 | 3
  longueur: number
  largeur: number
}

export interface Pose {
  id: string
  colonne: number
  rangee: number
  tourne: boolean
}

export const ARTICLES: readonly Article[] = [
  { id: 'a1', nom: 'Paquet de plaques de plâtre', commande: 1, longueur: 4, largeur: 2 },
  { id: 'a2', nom: 'Botte de planches', commande: 2, longueur: 4, largeur: 2 },
  { id: 'a3', nom: 'Palette de parpaings', commande: 3, longueur: 2, largeur: 2 },
  { id: 'a4', nom: 'Palette de ciment', commande: 1, longueur: 2, largeur: 2 },
  { id: 'a5', nom: 'Fenêtres', commande: 2, longueur: 2, largeur: 2 },
  { id: 'a6', nom: 'Poutre', commande: 3, longueur: 3, largeur: 1 },
  { id: 'a7', nom: 'Bastaings', commande: 1, longueur: 3, largeur: 1 },
  { id: 'a8', nom: 'Rails métalliques', commande: 2, longueur: 2, largeur: 1 },
  { id: 'a9', nom: 'Laine de verre', commande: 3, longueur: 2, largeur: 1 },
  { id: 'a10', nom: 'Fenêtre de toit', commande: 1, longueur: 2, largeur: 1 },
]

export const CASES_TOTALES = COLONNES * RANGEES

export function trouverArticle(id: string): Article {
  const a = ARTICLES.find((x) => x.id === id)
  if (!a) throw new Error(`Article inconnu : ${id}`)
  return a
}

/** Taille occupée dans la grille : longueur sur les colonnes, sauf si l'article est tourné. */
export function emprise(a: Article, tourne: boolean): { colonnes: number; rangees: number } {
  return tourne
    ? { colonnes: a.largeur, rangees: a.longueur }
    : { colonnes: a.longueur, rangees: a.largeur }
}

/** Les cases couvertes par une pose, sous la forme « colonne,rangée ». */
export function casesDe(p: Pose): string[] {
  const { colonnes, rangees } = emprise(trouverArticle(p.id), p.tourne)
  const cases: string[] = []
  for (let c = p.colonne; c < p.colonne + colonnes; c++) {
    for (let r = p.rangee; r < p.rangee + rangees; r++) cases.push(`${c},${r}`)
  }
  return cases
}

export type Verdict = { permis: true } | { permis: false; raison: 'horsCamion' | 'chevauchement' }

/** La pose tient-elle dans le camion sans chevaucher les articles déjà posés ? */
export function verifier(pose: Pose, posees: readonly Pose[]): Verdict {
  const { colonnes, rangees } = emprise(trouverArticle(pose.id), pose.tourne)
  if (
    pose.colonne < 0 ||
    pose.rangee < 0 ||
    pose.colonne + colonnes > COLONNES ||
    pose.rangee + rangees > RANGEES
  ) {
    return { permis: false, raison: 'horsCamion' }
  }
  const occupees = new Set(posees.filter((p) => p.id !== pose.id).flatMap(casesDe))
  return casesDe(pose).some((c) => occupees.has(c))
    ? { permis: false, raison: 'chevauchement' }
    : { permis: true }
}

/** Remplissage du camion, en pourcentage entier des cases. */
export function remplissage(posees: readonly Pose[]): number {
  const cases = new Set(posees.flatMap(casesDe))
  return Math.round((cases.size / CASES_TOTALES) * 100)
}

/**
 * Le solveur : remplit le camion case par case, toujours la première case
 * libre (du fond vers les portes), en essayant chaque article restant dans
 * ses deux sens. Retour arrière dès qu'un article ne tient pas. Avec 10
 * articles, la réponse arrive en quelques millisecondes.
 */
export function resoudre(articles: readonly Article[] = ARTICLES): Pose[] | null {
  const posees: Pose[] = []
  const occupe = new Set<string>()

  function premiereLibre(): { colonne: number; rangee: number } | null {
    for (let c = 0; c < COLONNES; c++) {
      for (let r = 0; r < RANGEES; r++) if (!occupe.has(`${c},${r}`)) return { colonne: c, rangee: r }
    }
    return null
  }

  function chercher(restants: readonly Article[]): boolean {
    const libre = premiereLibre()
    if (!libre) return true
    const essayes = new Set<string>()
    for (const a of restants) {
      for (const tourne of a.longueur === a.largeur ? [false] : [false, true]) {
        // Deux articles de même taille donnent le même essai : inutile de le refaire.
        const cle = `${emprise(a, tourne).colonnes}x${emprise(a, tourne).rangees}`
        if (essayes.has(cle)) continue
        essayes.add(cle)
        const pose = { id: a.id, ...libre, tourne }
        if (!verifier(pose, posees).permis) continue
        posees.push(pose)
        const cases = casesDe(pose)
        cases.forEach((c) => occupe.add(c))
        if (chercher(restants.filter((x) => x.id !== a.id))) return true
        posees.pop()
        cases.forEach((c) => occupe.delete(c))
      }
    }
    return false
  }

  return chercher(articles) ? posees : null
}
