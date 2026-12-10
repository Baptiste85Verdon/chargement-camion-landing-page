import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/ibm-plex-sans/700.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/600.css'
import './style.css'
import { type Contact, envoyer, valider } from './contact'
import {
  ARTICLES,
  COLONNES,
  type Pose,
  RANGEES,
  bloques,
  casesDe,
  emprise,
  remplissage,
  resoudre,
  trouverArticle,
  verifier,
} from './jeu'
import { appliquerChoix, etiqueter, lireChoix, suivre } from './mesure'

const config = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL ?? '',
  supabaseCle: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '',
  clarityId: import.meta.env.VITE_CLARITY_ID ?? '',
  urlDemo: import.meta.env.VITE_URL_DEMO ?? '',
}

function element<T extends HTMLElement>(id: string): T {
  const e = document.getElementById(id)
  if (!e) throw new Error(`Élément manquant : #${id}`)
  return e as T
}

// --- Consentement ---------------------------------------------------------------

const bandeau = element<HTMLElement>('consentement-bandeau')

function choisir(choix: 'accepte' | 'refuse') {
  appliquerChoix(choix, config.clarityId)
  bandeau.hidden = true
}

element('consentement-accepter').addEventListener('click', () => choisir('accepte'))
element('consentement-refuser').addEventListener('click', () => choisir('refuse'))
element('gerer-cookies').addEventListener('click', () => {
  bandeau.hidden = false
  element('consentement-refuser').focus()
})

const choixEnregistre = lireChoix()
if (choixEnregistre) appliquerChoix(choixEnregistre, config.clarityId)
else bandeau.hidden = false

// --- Lien vers la démo ----------------------------------------------------------

const lienDemo = element<HTMLAnchorElement>('lien-demo')
if (config.urlDemo) {
  lienDemo.href = config.urlDemo
  lienDemo.addEventListener('click', () => suivre('clic_demo'))
} else {
  lienDemo.remove()
}

// --- Mini-jeu ---------------------------------------------------------------------

const DUREE = 30
const camion = element<HTMLDivElement>('jeu-camion')
const liste = element<HTMLUListElement>('jeu-articles')
const annonce = element<HTMLParagraphElement>('jeu-annonce')
const boutonDemarrer = element<HTMLButtonElement>('jeu-demarrer')
const boutonTourner = element<HTMLButtonElement>('jeu-tourner')
const sansChrono = element<HTMLInputElement>('jeu-sans-chrono')
const affichageTemps = element<HTMLSpanElement>('jeu-temps')
const affichageRemplissage = element<HTMLSpanElement>('jeu-remplissage')
const affichageOrdre = element<HTMLSpanElement>('jeu-ordre')
const RANGS = ['', 'livrée 1re', 'livrée 2e', 'en dernier']
const resultat = element<HTMLDivElement>('jeu-resultat')

interface Etat {
  enCours: boolean
  fini: boolean
  posees: Pose[]
  choisi: string | null
  tourne: Record<string, boolean>
  restant: number
  debut: number
  minuteur: number | null
}

const etat: Etat = {
  enCours: false,
  fini: false,
  posees: [],
  choisi: null,
  tourne: {},
  restant: DUREE,
  debut: 0,
  minuteur: null,
}

let dernierScore: number | null = null

function dire(texte: string) {
  annonce.textContent = texte
}

function grille(cible: HTMLElement, posees: readonly Pose[], interactive: boolean) {
  cible.replaceChildren()
  const coinces = new Set(bloques(posees).map((p) => p.id))
  if (interactive) {
    for (let r = 0; r < RANGEES; r++) {
      for (let c = 0; c < COLONNES; c++) {
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 'camion__case'
        b.style.gridArea = `${r + 1} / ${c + 1}`
        b.dataset.colonne = String(c)
        b.dataset.rangee = String(r)
        b.setAttribute('aria-label', `Case ${c + 1} depuis le fond, rangée ${r + 1}`)
        b.addEventListener('click', () => poserChoisi(c, r))
        cible.appendChild(b)
      }
    }
  }
  for (const p of posees) {
    const a = trouverArticle(p.id)
    const { colonnes, rangees } = emprise(a, p.tourne)
    const bloc = document.createElement(interactive ? 'button' : 'span')
    const coince = coinces.has(p.id)
    bloc.className = `camion__article c${a.commande}${coince ? ' camion__article--bloque' : ''}`
    bloc.style.gridArea = `${p.rangee + 1} / ${p.colonne + 1} / span ${rangees} / span ${colonnes}`
    bloc.textContent = coince ? `C${a.commande} bloqué` : `C${a.commande}`
    if (bloc instanceof HTMLButtonElement) {
      bloc.type = 'button'
      bloc.setAttribute(
        'aria-label',
        `${a.nom}, commande C${a.commande}, posé${coince ? ', bloqué derrière une commande livrée plus tard' : ''}. Retirer`,
      )
      bloc.addEventListener('click', () => retirer(p.id))
    }
    cible.appendChild(bloc)
  }
}

function forme(colonnes: number, rangees: number, commande: number): HTMLElement {
  const f = document.createElement('span')
  f.className = 'piece__forme'
  f.setAttribute('aria-hidden', 'true')
  f.style.gridTemplateColumns = `repeat(${colonnes}, 12px)`
  for (let i = 0; i < colonnes * rangees; i++) {
    const s = document.createElement('span')
    s.className = `c${commande}`
    f.appendChild(s)
  }
  return f
}

function afficherListe() {
  liste.replaceChildren()
  const restants = ARTICLES.filter((a) => !etat.posees.some((p) => p.id === a.id))
  element('jeu-compte').textContent = String(restants.length)
  if (restants.length === 0) {
    const li = document.createElement('li')
    li.className = 'plateau__vide'
    li.textContent = 'Tous les articles sont dans le camion.'
    liste.appendChild(li)
  }
  for (const a of restants) {
    const tourne = etat.tourne[a.id] ?? false
    const { colonnes, rangees } = emprise(a, tourne)
    const li = document.createElement('li')
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'piece'
    b.dataset.id = a.id
    b.setAttribute('aria-pressed', String(etat.choisi === a.id))
    b.disabled = !etat.enCours
    const nom = document.createElement('span')
    nom.textContent = a.nom
    const taille = document.createElement('span')
    taille.className = 'piece__taille'
    taille.textContent = `C${a.commande} ${RANGS[a.commande]} · ${colonnes} × ${rangees}`
    b.append(nom, forme(colonnes, rangees, a.commande), taille)
    b.addEventListener('click', () => choisir_(a.id))
    b.addEventListener('pointerdown', (e) => commencerGlisser(e, a.id))
    li.appendChild(b)
    liste.appendChild(li)
  }
}

function rafraichir() {
  grille(camion, etat.posees, true)
  afficherListe()
  affichageRemplissage.textContent = `${remplissage(etat.posees)} % rempli`
  const n = bloques(etat.posees).length
  affichageOrdre.textContent = n === 0 ? 'ordre respecté' : `${n} bloqué${n > 1 ? 's' : ''}`
  affichageOrdre.classList.toggle('ordre--non', n > 0)
  boutonTourner.disabled = !etat.enCours || !etat.choisi
  element<HTMLButtonElement>('jeu-terminer').disabled = !etat.enCours
}

function choisir_(id: string) {
  if (!etat.enCours || ignorerClic) return
  etat.choisi = etat.choisi === id ? null : id
  rafraichir()
  if (etat.choisi) {
    const a = trouverArticle(id)
    dire(`${a.nom} choisi. Choisissez une case du camion pour son coin côté fond et paroi gauche.`)
  }
  // Le focus reste sur l'article choisi, pour enchaîner au clavier.
  liste.querySelector<HTMLButtonElement>(`[data-id="${id}"]`)?.focus()
}

function tourner() {
  if (!etat.choisi) return
  etat.tourne[etat.choisi] = !(etat.tourne[etat.choisi] ?? false)
  const id = etat.choisi
  rafraichir()
  dire(`${trouverArticle(id).nom} tourné.`)
  liste.querySelector<HTMLButtonElement>(`[data-id="${id}"]`)?.focus()
}

function poser(id: string, colonne: number, rangee: number): boolean {
  const pose: Pose = { id, colonne, rangee, tourne: etat.tourne[id] ?? false }
  const verdict = verifier(pose, etat.posees)
  const a = trouverArticle(id)
  if (!verdict.permis) {
    dire(
      verdict.raison === 'horsCamion'
        ? `${a.nom} dépasserait de la caisse. Choisissez une autre case ou tournez-le.`
        : `${a.nom} chevaucherait un autre article. Choisissez une autre case.`,
    )
    return false
  }
  etat.posees = [...etat.posees.filter((p) => p.id !== id), pose]
  etat.choisi = null
  rafraichir()
  const coince = bloques(etat.posees).some((p) => p.id === id)
  dire(
    `${a.nom} posé. Camion rempli à ${remplissage(etat.posees)} %.${
      coince ? ' Attention : il est coincé derrière une commande livrée plus tard.' : ''
    }`,
  )
  if (etat.posees.length === ARTICLES.length) terminer()
  return true
}

function poserChoisi(colonne: number, rangee: number) {
  if (!etat.enCours || !etat.choisi) return
  poser(etat.choisi, colonne, rangee)
}

function retirer(id: string) {
  if (!etat.enCours) return
  etat.posees = etat.posees.filter((p) => p.id !== id)
  etat.choisi = id
  rafraichir()
  dire(`${trouverArticle(id).nom} remis dans la liste, et choisi.`)
}

// Glisser un article de la liste vers le camion : souris, doigt et stylet.
let glisse: { id: string; fantome: HTMLElement; deplace: boolean; x: number; y: number } | null =
  null

function caseSous(x: number, y: number): { colonne: number; rangee: number } | null {
  const boite = camion.getBoundingClientRect()
  if (x < boite.left || x > boite.right || y < boite.top || y > boite.bottom) return null
  return {
    colonne: Math.floor(((x - boite.left) / boite.width) * COLONNES),
    rangee: Math.floor(((y - boite.top) / boite.height) * RANGEES),
  }
}

function commencerGlisser(e: PointerEvent, id: string) {
  if (!etat.enCours || e.button !== 0) return
  const a = trouverArticle(id)
  const { colonnes, rangees } = emprise(a, etat.tourne[id] ?? false)
  const boite = camion.getBoundingClientRect()
  const fantome = document.createElement('div')
  fantome.className = `fantome c${a.commande}`
  fantome.style.width = `${(boite.width / COLONNES) * colonnes}px`
  fantome.style.height = `${(boite.height / RANGEES) * rangees}px`
  fantome.hidden = true
  document.body.appendChild(fantome)
  glisse = { id, fantome, deplace: false, x: e.clientX, y: e.clientY }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function positionnerFantome(x: number, y: number) {
  if (!glisse) return
  const boite = camion.getBoundingClientRect()
  // Le pointeur tient l'article par sa première case (coin côté fond et paroi gauche).
  const demiCase = boite.width / COLONNES / 2
  glisse.fantome.style.left = `${x - demiCase}px`
  glisse.fantome.style.top = `${y - boite.height / RANGEES / 2}px`
}

document.addEventListener('pointermove', (e) => {
  if (!glisse) return
  if (!glisse.deplace && Math.hypot(e.clientX - glisse.x, e.clientY - glisse.y) < 5) return
  glisse.deplace = true
  glisse.fantome.hidden = false
  positionnerFantome(e.clientX, e.clientY)
  surligner(glisse.id, caseSous(e.clientX, e.clientY))
})

/** Pendant un glisser : les cases que prendrait l'article, si la place est libre. */
function surligner(id: string, c: { colonne: number; rangee: number } | null) {
  camion
    .querySelectorAll('.camion__case--survol')
    .forEach((x) => x.classList.remove('camion__case--survol'))
  if (!c) return
  const pose = { id, ...c, tourne: etat.tourne[id] ?? false }
  if (!verifier(pose, etat.posees).permis) return
  for (const k of casesDe(pose)) {
    const [col, ran] = k.split(',')
    camion
      .querySelector(`.camion__case[data-colonne="${col}"][data-rangee="${ran}"]`)
      ?.classList.add('camion__case--survol')
  }
}

/** Un glisser vient de finir : le clic qui suit sur l'article ne doit pas le choisir. */
let ignorerClic = false

document.addEventListener('pointerup', (e) => {
  if (!glisse) return
  const { id, fantome, deplace } = glisse
  glisse = null
  fantome.remove()
  surligner(id, null)
  if (!deplace) return
  ignorerClic = true
  window.setTimeout(() => (ignorerClic = false), 0)
  const c = caseSous(e.clientX, e.clientY)
  if (c) poser(id, c.colonne, c.rangee)
  else dire(`${trouverArticle(id).nom} lâché hors du camion.`)
})

document.addEventListener('pointercancel', () => {
  glisse?.fantome.remove()
  glisse = null
})

document.addEventListener('keydown', (e) => {
  if (!etat.enCours || e.ctrlKey || e.metaKey || e.altKey) return
  const cible = e.target as HTMLElement
  if (cible.matches('input, textarea')) return
  if (e.key === 'r' || e.key === 'R') {
    e.preventDefault()
    tourner()
  }
})

function tic() {
  const ecoule = Math.floor((Date.now() - etat.debut) / 1000)
  etat.restant = Math.max(0, DUREE - ecoule)
  affichageTemps.textContent = `${etat.restant} s`
  if (etat.restant === 10) dire('Plus que 10 secondes.')
  if (etat.restant === 0) terminer()
}

function demarrer() {
  etat.enCours = true
  etat.fini = false
  etat.posees = []
  etat.choisi = null
  etat.tourne = {}
  etat.debut = Date.now()
  etat.restant = DUREE
  resultat.hidden = true
  boutonDemarrer.textContent = 'Recommencer'
  if (etat.minuteur) window.clearInterval(etat.minuteur)
  if (sansChrono.checked) {
    affichageTemps.textContent = 'sans limite'
  } else {
    affichageTemps.textContent = `${DUREE} s`
    etat.minuteur = window.setInterval(tic, 250)
  }
  rafraichir()
  dire(
    sansChrono.checked
      ? 'C’est parti, sans limite de temps. Choisissez un article.'
      : 'C’est parti : 30 secondes. Choisissez un article.',
  )
  suivre('partie_commencee')
  liste.querySelector<HTMLButtonElement>('.piece')?.focus()
}

function terminer() {
  if (etat.fini) return
  etat.fini = true
  etat.enCours = false
  if (etat.minuteur) window.clearInterval(etat.minuteur)
  etat.minuteur = null
  const duree = Math.round((Date.now() - etat.debut) / 1000)
  const score = remplissage(etat.posees)
  const coinces = bloques(etat.posees).length
  dernierScore = score

  const t0 = performance.now()
  const solution = resoudre() ?? []
  const ms = Math.max(1, Math.round(performance.now() - t0))

  element('score-vous').textContent = `${score} %`
  element('score-vous-detail').textContent =
    `${etat.posees.length} articles sur ${ARTICLES.length}, en ${duree} s · ` +
    (coinces === 0
      ? 'ordre de livraison respecté'
      : `${coinces} article${coinces > 1 ? 's' : ''} bloqué${coinces > 1 ? 's' : ''}`)
  element('score-algo').textContent = `${remplissage(solution)} %`
  element('score-algo-detail').textContent =
    `${solution.length} articles sur ${ARTICLES.length}, en ${ms} ms · ordre de livraison respecté`
  element('resultat-verdict').textContent = verdict(score, coinces, duree)
  grille(element('jeu-solution'), solution, false)
  rafraichir()
  resultat.hidden = false
  dire(
    `Partie terminée : vous avez rempli ${score} % du camion. L’application : ${remplissage(solution)} % en ${ms} milliseconde${ms > 1 ? 's' : ''}.`,
  )
  element('resultat-titre').focus()

  etiqueter('score_jeu', String(score))
  etiqueter('ordre_respecte', coinces === 0 ? 'oui' : 'non')
  suivre('partie_terminee')
  if (score === 100) suivre('partie_parfaite')
}

/** Ce que dit le résultat : rempli ou non, ordre respecté ou non. */
function verdict(score: number, coinces: number, duree: number): string {
  const temps = `en ${duree} s`
  if (score === 100 && coinces === 0)
    return `Chargement parfait ${temps}, et dans le bon ordre. Vous chargez comme un ancien.`
  if (coinces > 0)
    return `Camion rempli à ${score} % ${temps}, mais ${coinces} article${coinces > 1 ? 's sont coincés' : ' est coincé'} derrière une commande livrée plus tard : au premier arrêt, il faudra décharger pour l’atteindre. L’application respecte l’ordre de livraison automatiquement.`
  return `Ordre de livraison respecté, mais il reste ${100 - score} % de place dans le camion. L’application, elle, le remplit entièrement.`
}

boutonDemarrer.addEventListener('click', demarrer)
element('jeu-terminer').addEventListener('click', terminer)
boutonTourner.addEventListener('click', tourner)
element('jeu-rejouer').addEventListener('click', demarrer)
rafraichir()

// --- Formulaire de contact -------------------------------------------------------

const formulaire = element<HTMLFormElement>('formulaire')
const resume = element<HTMLDivElement>('resume-erreurs')
const annonceFormulaire = element<HTMLParagraphElement>('formulaire-annonce')
const boutonEnvoyer = element<HTMLButtonElement>('envoyer')

function montrerErreur(champ: 'email' | 'consentement', message?: string) {
  const entree = element<HTMLInputElement>(champ)
  const zone = element<HTMLParagraphElement>(`${champ}-erreur`)
  zone.hidden = !message
  zone.textContent = message ?? ''
  if (message) {
    entree.setAttribute('aria-invalid', 'true')
    entree.setAttribute('aria-describedby', `${champ}-erreur`)
  } else {
    entree.removeAttribute('aria-invalid')
    entree.removeAttribute('aria-describedby')
  }
}

formulaire.addEventListener('submit', async (e) => {
  e.preventDefault()
  const donnees = new FormData(formulaire)
  const contact: Contact = {
    email: String(donnees.get('email') ?? ''),
    nom: String(donnees.get('nom') ?? ''),
    entreprise: String(donnees.get('entreprise') ?? ''),
    message: String(donnees.get('message') ?? ''),
    scoreJeu: dernierScore,
    consentement: donnees.get('consentement') === 'on',
  }
  const erreurs = valider(contact)
  montrerErreur('email', erreurs.email)
  montrerErreur('consentement', erreurs.consentement)
  const messages = Object.entries(erreurs)
  if (messages.length) {
    resume.hidden = false
    resume.replaceChildren()
    const titre = document.createElement('p')
    titre.textContent =
      messages.length === 1 ? 'Une information est à corriger :' : 'Deux informations sont à corriger :'
    const ul = document.createElement('ul')
    for (const [champ, message] of messages) {
      const li = document.createElement('li')
      const a = document.createElement('a')
      a.href = `#${champ}`
      a.textContent = message
      li.appendChild(a)
      ul.appendChild(li)
    }
    resume.append(titre, ul)
    resume.focus()
    return
  }
  resume.hidden = true
  boutonEnvoyer.disabled = true
  boutonEnvoyer.textContent = 'Envoi en cours…'
  try {
    await envoyer(contact, config.supabaseUrl, config.supabaseCle)
    formulaire.reset()
    annonceFormulaire.textContent =
      'Merci, votre demande est envoyée. Nous vous recontactons très vite.'
    suivre('contact_envoye')
  } catch {
    annonceFormulaire.textContent =
      'L’envoi n’a pas abouti. Vérifiez votre connexion, puis réessayez.'
  } finally {
    boutonEnvoyer.disabled = false
    boutonEnvoyer.textContent = 'Envoyer'
  }
})
