import { describe, expect, it } from 'vitest'
import { ARTICLES, CASES_TOTALES, bloques, remplissage, resoudre, verifier } from './jeu'

describe('mini-jeu de chargement', () => {
  it('les articles remplissent exactement le camion', () => {
    const cases = ARTICLES.reduce((s, a) => s + a.longueur * a.largeur, 0)
    expect(cases).toBe(CASES_TOTALES)
  })

  it('refuse un article qui sort du camion ou en chevauche un autre', () => {
    expect(verifier({ id: 'a1', colonne: 8, rangee: 0, tourne: false }, [])).toEqual({
      permis: false,
      raison: 'horsCamion',
    })
    const posee = { id: 'a1', colonne: 0, rangee: 0, tourne: false }
    expect(verifier({ id: 'a5', colonne: 2, rangee: 1, tourne: false }, [posee])).toEqual({
      permis: false,
      raison: 'chevauchement',
    })
    expect(verifier({ id: 'a5', colonne: 4, rangee: 0, tourne: false }, [posee]).permis).toBe(true)
  })

  it('le solveur trouve un chargement à 100 % qui respecte l’ordre de livraison', () => {
    const solution = resoudre()
    expect(solution).not.toBeNull()
    expect(solution).toHaveLength(ARTICLES.length)
    expect(remplissage(solution ?? [])).toBe(100)
    expect(bloques(solution ?? [])).toEqual([])
  })

  it('repère un article de C1 coincé derrière un article de C3', () => {
    // a1 (C1) au fond, a10 (C3) devant lui sur la même rangée : a1 est bloqué.
    const c1 = { id: 'a1', colonne: 0, rangee: 0, tourne: false }
    const c3 = { id: 'a10', colonne: 3, rangee: 0, tourne: false }
    expect(bloques([c1, c3])).toEqual([c1])
    // Sur d'autres rangées, rien ne bloque.
    expect(bloques([c1, { ...c3, rangee: 2 }])).toEqual([])
    // C3 au fond et C1 devant : c'est le bon ordre.
    expect(bloques([{ ...c1, colonne: 7 }, { ...c3, colonne: 0 }])).toEqual([])
  })
})
